//! Realtime speech-to-text over WebSocket.
//!
//! All three vendors follow the same shape — open a socket, optionally send a JSON
//! config frame, stream binary PCM, then send a finalize frame and drain the last
//! results. Only the URL, auth header, and result JSON differ, so that variation is
//! isolated behind [`WsProtocol`] and the transport lives here once.

pub mod assemblyai;
pub mod deepgram;
pub mod local;
pub mod models;
pub mod soniox;

use crate::audio::capture::TARGET_SAMPLE_RATE;
use crate::settings::{SttProviderKind, SttSettings};
use anyhow::{anyhow, Context, Result};
use futures_util::{SinkExt, StreamExt};
use std::net::SocketAddr;
use std::sync::{Arc, OnceLock};
use std::time::{Duration, Instant};
use tokio::net::TcpStream;
use tokio::sync::mpsc::{self, UnboundedReceiver, UnboundedSender};
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::http::Request;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{Connector, MaybeTlsStream, WebSocketStream};

/// How long to keep reading after we tell the provider we're done talking.
const DRAIN_TIMEOUT: Duration = Duration::from_secs(8);

/// How long one attempt to open the socket may take.
///
/// A stalled TLS handshake, a hung proxy or a captive portal never errors on its own,
/// and an unbounded connect means the take records with no partials and only reveals
/// itself as a hang at stop time. This bounds a single [`connect`], the address
/// attempts included; [`CONNECT_BUDGET`] bounds all of them together.
const CONNECT_TIMEOUT: Duration = Duration::from_secs(8);

/// Total time spent opening the socket, retries included.
///
/// Audio keeps queueing in the take's channel while this runs, so a retry costs the
/// user nothing they said — the first words simply reach the provider a little late.
/// Kept under the session's 20 s finalize window with room for the drain, so a take
/// stopped mid-retry still ends on its own.
const CONNECT_BUDGET: Duration = Duration::from_secs(12);

/// Attempts to open the socket before giving up, with the pause before each retry.
///
/// One failed connect used to end the take with "could not create connection". On a
/// busy machine or a flaky link the first attempt is exactly the one most likely to
/// fail — a DNS answer that arrives late, a TLS handshake starved of CPU — while the
/// second, a moment later, goes straight through.
const CONNECT_RETRY_DELAYS: [Duration; 2] = [Duration::from_millis(300), Duration::from_millis(900)];

/// Head start one address gets before the next one is raced alongside it, per RFC 8305.
///
/// Long enough that a healthy link wins outright and only one connection is ever opened,
/// short enough that a dead family costs a quarter second rather than the whole budget.
const ATTEMPT_DELAY: Duration = Duration::from_millis(250);

/// How long any single write to the socket may take.
///
/// Sends stall rather than fail when the far end stops reading and the kernel buffer
/// fills, which is what a half-dead connection looks like. This is awaited inside the
/// same `select!` that reads results, so a stalled write freezes the whole take.
const SEND_TIMEOUT: Duration = Duration::from_secs(10);

/// Smallest audio frame worth putting on the wire, in bytes of 16 kHz mono PCM16.
///
/// The microphone hands us whatever the device's buffer size works out to — often 10 ms
/// or less — and AssemblyAI rejects anything under 50 ms outright (error 3007, "Input
/// Duration Violation"), killing the socket a few seconds into a take. 100 ms sits in
/// the middle of every vendor's accepted range and cuts the frame rate tenfold, which
/// the other two providers are happier with too.
const MIN_FRAME_BYTES: usize = (TARGET_SAMPLE_RATE as usize / 10) * 2;

#[derive(Debug, Clone)]
pub enum SttEvent {
    /// Interim hypothesis — shown live, replaced by later text.
    Partial(String),
    /// Committed text, appended to the running transcript.
    Final(String),
}

/// Vendor-specific pieces of the streaming protocol.
pub trait WsProtocol: Send {
    /// Connection request, including any auth headers.
    fn request(&self) -> Result<Request<()>>;
    /// Configuration frame sent before any audio, if the vendor needs one.
    fn init_message(&self) -> Option<Message>;
    /// Frame that tells the vendor no more audio is coming.
    fn finish_message(&self) -> Message;
    /// Turn one inbound text frame into zero or more transcript events.
    ///
    /// Returns `Err` when the frame is the vendor telling us the session is over —
    /// a rejected key, an unknown model, an exhausted quota. Those arrive as ordinary
    /// text frames a second or two into the take and are followed by a close, so a
    /// parser that shrugs them off turns a fixable configuration mistake into an
    /// empty transcript and an overlay that vanishes for no stated reason.
    fn parse(&mut self, text: &str) -> Result<Vec<SttEvent>>;
}

pub fn build_protocol(settings: &SttSettings, api_key: String) -> Box<dyn WsProtocol> {
    match settings.provider {
        SttProviderKind::Soniox => Box::new(soniox::Soniox::new(settings, api_key)),
        SttProviderKind::Deepgram => Box::new(deepgram::Deepgram::new(settings, api_key)),
        SttProviderKind::AssemblyAi => Box::new(assemblyai::AssemblyAi::new(api_key)),
        SttProviderKind::Local => unreachable!("on-device recognition has no socket; see stt::local"),
    }
}

/// Opens the WebSocket, racing the endpoint's addresses instead of walking them in order.
///
/// `connect_async` hands the whole resolved list to `TcpStream::connect`, which tries one
/// address at a time and only moves on once the kernel gives up on the current one. On a
/// host whose IPv6 route is blackholed — packets dropped, no ICMP back — that first
/// attempt hangs for minutes, so [`CONNECT_TIMEOUT`] fires long before the working IPv4
/// address is ever reached and every provider looks unreachable while `curl` on the same
/// machine is fine. Browsers and `reqwest` avoid this with Happy Eyeballs (RFC 8305);
/// nothing does it for us on the WebSocket path, so it happens here.
async fn connect(request: Request<()>) -> Result<WebSocketStream<MaybeTlsStream<TcpStream>>> {
    let uri = request.uri();
    let host = uri.host().context("stt endpoint has no host")?.to_string();
    let port = uri.port_u16().unwrap_or(match uri.scheme_str() {
        Some("ws") | Some("http") => 80,
        _ => 443,
    });

    // With a proxy configured the dialling above targets the proxy instead, and the
    // CONNECT tunnel turns that socket into a pipe to the provider before TLS runs over
    // the top of it. No fallback to the direct route on failure, deliberately: the
    // proxy is here because the direct route was measured to be the broken one, and
    // silently going back to it would hide a typo'd address behind the exact symptom
    // the proxy was turned on to cure.
    let stream = match crate::proxy::current() {
        Some(proxy) => {
            let mut stream = connect_tcp(&proxy.host, proxy.port)
                .await
                .with_context(|| format!("connecting to the proxy at {}:{}", proxy.host, proxy.port))?;
            crate::proxy::tunnel(&mut stream, &host, port).await?;
            stream
        }
        None => connect_tcp(&host, port).await?,
    };
    let connector = tls_connector().await;
    let (ws, _) = tokio_tungstenite::client_async_tls_with_config(request, stream, None, connector)
        .await
        .context("websocket handshake")?;
    Ok(ws)
}

/// The TLS settings every take reuses, built once.
///
/// Left to itself `tokio-tungstenite` rebuilds them on every connection, and that
/// means reading the operating system's whole certificate store — a synchronous
/// walk of the Keychain on macOS or the certificate store on Windows that runs to
/// hundreds of milliseconds, and to seconds on a machine that is short of memory.
/// It ran on the async runtime in the middle of [`connect`], so every press of the
/// dictation key paid for it before the first word could be sent, and on a slow
/// machine it was enough on its own to push the connect past its timeout.
static TLS_CONFIG: OnceLock<Option<Arc<rustls::ClientConfig>>> = OnceLock::new();

fn load_tls_config() -> Option<Arc<rustls::ClientConfig>> {
    let started = Instant::now();
    let rustls_native_certs::CertificateResult { certs, errors, .. } =
        rustls_native_certs::load_native_certs();
    if !errors.is_empty() {
        log::warn!("some system root certificates could not be read: {errors:?}");
    }
    let mut roots = rustls::RootCertStore::empty();
    let (added, ignored) = roots.add_parsable_certificates(certs);
    if added == 0 {
        // Leave it to tokio-tungstenite, which reports a missing store with a clearer
        // error than an empty root list would produce at handshake time.
        log::warn!("no usable system root certificates ({ignored} ignored)");
        return None;
    }
    let config = rustls::ClientConfig::builder_with_provider(Arc::new(
        rustls::crypto::ring::default_provider(),
    ))
    .with_safe_default_protocol_versions()
    .map_err(|e| log::warn!("could not build the TLS settings: {e}"))
    .ok()?
    .with_root_certificates(roots)
    .with_no_client_auth();
    log::info!(
        "loaded {added} root certificates in {} ms",
        started.elapsed().as_millis()
    );
    Some(Arc::new(config))
}

/// Builds the shared TLS settings now, so the first take does not wait for them.
/// Blocking — call it from a background thread at startup.
pub fn warm_up() {
    let _ = TLS_CONFIG.get_or_init(load_tls_config);
}

/// The shared TLS settings, built off the async runtime if nobody has yet.
async fn tls_connector() -> Option<Connector> {
    let config = match TLS_CONFIG.get() {
        Some(config) => config.clone(),
        None => tokio::task::spawn_blocking(|| TLS_CONFIG.get_or_init(load_tls_config).clone())
            .await
            .ok()
            .flatten(),
    };
    config.map(Connector::Rustls)
}

/// Opens the socket, retrying failures a retry can fix within [`CONNECT_BUDGET`].
///
/// Takes `&mut` only because a shared reference to a `Send`-but-not-`Sync` protocol
/// cannot be held across an await in a task that has to be `Send`.
async fn connect_with_retry(
    protocol: &mut dyn WsProtocol,
) -> Result<WebSocketStream<MaybeTlsStream<TcpStream>>> {
    let deadline = Instant::now() + CONNECT_BUDGET;
    let mut attempt = 0usize;
    loop {
        let remaining = deadline.saturating_duration_since(Instant::now());
        let budget = remaining.min(CONNECT_TIMEOUT);
        let result = match tokio::time::timeout(budget, connect(protocol.request()?)).await {
            Ok(result) => result,
            Err(_) => Err(anyhow!(
                "the speech provider did not answer within {}s — check your connection",
                budget.as_secs()
            )),
        };
        let error = match result {
            Ok(ws) => {
                if attempt > 0 {
                    log::info!("connected to the speech provider on attempt {}", attempt + 1);
                }
                return Ok(ws);
            }
            Err(e) => e,
        };

        let Some(delay) = CONNECT_RETRY_DELAYS.get(attempt).copied() else {
            return Err(error);
        };
        if !is_retryable(&error) {
            return Err(error);
        }
        // Not worth starting an attempt with less than a second to run.
        if deadline.saturating_duration_since(Instant::now()) < delay + Duration::from_secs(1) {
            return Err(error);
        }
        log::warn!("speech provider connect failed, retrying: {error:#}");
        tokio::time::sleep(delay).await;
        attempt += 1;
    }
}

/// Whether trying again could help. The provider turning the request down — a wrong
/// key, an unknown model, a used-up quota — comes back the same every time, and
/// retrying it would only delay the message that says what to fix.
fn is_retryable(error: &anyhow::Error) -> bool {
    use tokio_tungstenite::tungstenite::Error as WsError;
    !error.chain().any(|cause| {
        matches!(
            cause.downcast_ref::<WsError>(),
            Some(WsError::Http(response)) if response.status().is_client_error()
        )
    })
}

/// Connects to the first address that answers, giving each one an [`ATTEMPT_DELAY`] head start
/// before the next joins the race. An address that fails outright pulls the next one in
/// immediately rather than waiting out its delay.
async fn connect_tcp(host: &str, port: u16) -> Result<TcpStream> {
    let mut addrs: Vec<SocketAddr> = tokio::net::lookup_host((host, port))
        .await
        .with_context(|| format!("resolving {host}"))?
        .collect();
    if addrs.is_empty() {
        return Err(anyhow!("{host} resolved to no addresses"));
    }
    interleave_families(&mut addrs);

    let mut remaining = addrs.into_iter().peekable();
    let mut in_flight = futures_util::stream::FuturesUnordered::new();
    let mut last_err: Option<std::io::Error> = None;

    loop {
        if let Some(addr) = remaining.next() {
            in_flight.push(async move { (addr, TcpStream::connect(addr).await) });
        }
        if in_flight.is_empty() {
            break;
        }

        if remaining.peek().is_some() {
            match tokio::time::timeout(ATTEMPT_DELAY, in_flight.next()).await {
                Ok(Some((_, Ok(stream)))) => return Ok(stream),
                Ok(Some((addr, Err(e)))) => {
                    log::debug!("stt connect to {addr} failed: {e}");
                    last_err = Some(e);
                }
                Ok(None) => break,
                // Head start spent without an answer — go round and start the next one.
                Err(_) => {}
            }
        } else {
            // Everything has been started; nothing left to do but wait them out.
            while let Some((addr, result)) = in_flight.next().await {
                match result {
                    Ok(stream) => return Ok(stream),
                    Err(e) => {
                        log::debug!("stt connect to {addr} failed: {e}");
                        last_err = Some(e);
                    }
                }
            }
            break;
        }
    }

    Err(match last_err {
        Some(e) => anyhow::Error::new(e).context(format!("connecting to {host}:{port}")),
        None => anyhow!("could not connect to {host}:{port}"),
    })
}

/// Reorders addresses so the two families alternate, keeping the resolver's own order
/// within each and leading with whichever family it put first.
///
/// Leading with the resolver's choice keeps the system's preference intact; alternating
/// is what caps a dead family's cost at one head start instead of one per address.
fn interleave_families(addrs: &mut Vec<SocketAddr>) {
    let lead_is_v6 = addrs.first().is_some_and(SocketAddr::is_ipv6);
    let (lead, rest): (Vec<SocketAddr>, Vec<SocketAddr>) = addrs
        .iter()
        .copied()
        .partition(|addr| addr.is_ipv6() == lead_is_v6);

    let mut lead = lead.into_iter();
    let mut rest = rest.into_iter();
    addrs.clear();
    loop {
        let (a, b) = (lead.next(), rest.next());
        if a.is_none() && b.is_none() {
            break;
        }
        addrs.extend(a);
        addrs.extend(b);
    }
}

#[cfg(test)]
mod connect_tests {
    use super::*;

    fn http_error(status: u16) -> anyhow::Error {
        let response = tokio_tungstenite::tungstenite::http::Response::builder()
            .status(status)
            .body(None)
            .expect("response");
        anyhow::Error::new(tokio_tungstenite::tungstenite::Error::Http(response))
            .context("websocket handshake")
    }

    /// A rejected key answers the same on every try; retrying only delays saying so.
    #[test]
    fn a_refused_request_is_not_retried() {
        assert!(!is_retryable(&http_error(401)));
        assert!(!is_retryable(&http_error(403)));
    }

    #[test]
    fn network_and_server_failures_are_retried() {
        assert!(is_retryable(&http_error(503)));
        assert!(is_retryable(&anyhow!("connecting to api.soniox.com:443")));
        let io = std::io::Error::new(std::io::ErrorKind::ConnectionReset, "reset");
        assert!(is_retryable(&anyhow::Error::new(io).context("websocket handshake")));
    }

    /// Retries plus the drain must still fit inside the session's finalize window,
    /// or a take stopped mid-retry would be cut off by the outer timeout instead.
    #[test]
    fn the_connect_budget_leaves_room_for_the_drain() {
        assert!(CONNECT_BUDGET + DRAIN_TIMEOUT <= Duration::from_secs(20));
        assert!(CONNECT_TIMEOUT <= CONNECT_BUDGET);
    }

    fn addrs(list: &[&str]) -> Vec<SocketAddr> {
        list.iter().map(|a| a.parse().expect("addr")).collect()
    }

    /// The shape that broke Soniox on a host with no working IPv6: the resolver returns
    /// both AAAA records first, so unsorted the second dead address is tried before the
    /// first live one.
    #[test]
    fn alternates_families_keeping_resolver_order() {
        let mut list = addrs(&["[::1]:443", "[::2]:443", "1.1.1.1:443", "1.0.0.1:443"]);
        interleave_families(&mut list);
        assert_eq!(
            list,
            addrs(&["[::1]:443", "1.1.1.1:443", "[::2]:443", "1.0.0.1:443"])
        );
    }

    #[test]
    fn leads_with_whichever_family_the_resolver_put_first() {
        let mut list = addrs(&["1.1.1.1:443", "[::1]:443"]);
        interleave_families(&mut list);
        assert_eq!(list, addrs(&["1.1.1.1:443", "[::1]:443"]));
    }

    /// A single-family answer must come back untouched, not reordered or dropped.
    #[test]
    fn leaves_a_single_family_alone() {
        let mut list = addrs(&["1.1.1.1:443", "1.0.0.1:443", "8.8.8.8:443"]);
        interleave_families(&mut list);
        assert_eq!(list, addrs(&["1.1.1.1:443", "1.0.0.1:443", "8.8.8.8:443"]));
    }

    #[test]
    fn handles_an_empty_list() {
        let mut list: Vec<SocketAddr> = Vec::new();
        interleave_families(&mut list);
        assert!(list.is_empty());
    }
}

/// What a finished stream hands back: the words, plus why it ended early if it did.
///
/// The transcript outranks the failure. A connection that dies mid-take — sleeping
/// laptop, dropped wifi, a provider that closes on us — used to be reported as a bare
/// error, and every word already committed went with it, including the ones the user
/// had just watched appear on the overlay. Those words are returned either way now;
/// `incomplete` is what says the take was cut short.
pub struct StreamOutcome {
    pub transcript: String,
    /// `None` when the stream ended because the user stopped talking.
    pub incomplete: Option<String>,
}

/// Streams `audio_rx` to the provider until the sender is dropped, forwarding
/// interim results to `events`. Resolves with whatever was transcribed — `Err` only
/// when the stream broke with nothing to show for it.
pub async fn run_stream(
    mut protocol: Box<dyn WsProtocol>,
    mut audio_rx: UnboundedReceiver<Vec<u8>>,
    events: UnboundedSender<SttEvent>,
) -> Result<StreamOutcome> {
    let ws = connect_with_retry(protocol.as_mut())
        .await
        .context("connecting to speech provider")?;
    let (mut writer, mut reader) = ws.split();

    if let Some(init) = protocol.init_message() {
        writer.send(init).await.context("sending stt config")?;
    }

    let mut transcript = String::new();
    let mut audio_done = false;
    let mut pending = Vec::with_capacity(MIN_FRAME_BYTES * 2);
    // Why the socket stopped accepting audio, when it was not because the user
    // finished speaking. Reported at the end, but only if nothing was transcribed —
    // a stream that dies after producing words should still hand those words over.
    let mut broke_early: Option<String> = None;

    loop {
        tokio::select! {
            // Audio side: forward chunks; a closed channel means the take is over.
            chunk = audio_rx.recv(), if !audio_done => match chunk {
                Some(bytes) => {
                    pending.extend_from_slice(&bytes);
                    if pending.len() >= MIN_FRAME_BYTES {
                        let frame = std::mem::take(&mut pending);
                        pending.reserve(MIN_FRAME_BYTES * 2);
                        if let Err(e) = send_bounded(&mut writer, Message::Binary(frame)).await {
                            log::warn!("stt socket unusable while sending audio: {e}");
                            broke_early = Some(format!("the connection dropped mid-take: {e}"));
                            audio_done = true;
                        }
                    }
                }
                None => {
                    audio_done = true;
                    // The tail is usually shorter than a full frame. Vendors accept a
                    // short final frame; dropping it would clip the last syllable.
                    if !pending.is_empty() {
                        let tail = Message::Binary(std::mem::take(&mut pending));
                        let _ = send_bounded(&mut writer, tail).await;
                    }
                    let _ = send_bounded(&mut writer, protocol.finish_message()).await;
                }
            },

            // Result side.
            msg = reader.next() => match msg {
                Some(Ok(Message::Text(text))) => match protocol.parse(&text) {
                    Ok(parsed) => {
                        for event in parsed {
                            if let SttEvent::Final(ref t) = event {
                                append_segment(&mut transcript, t);
                            }
                            let _ = events.send(event);
                        }
                    }
                    // The provider ending the session on us mid-take: a rejected key,
                    // an exhausted quota. Whatever it committed before saying so is
                    // still the user's, so this stops the loop instead of unwinding
                    // out of the function with the transcript still in hand.
                    Err(e) => {
                        broke_early.get_or_insert_with(|| format!("{e}"));
                        break;
                    }
                },
                // A close before the user has finished speaking is the provider ending
                // the session on us, and its reason is the only clue about why.
                Some(Ok(Message::Close(frame))) => {
                    if !audio_done {
                        broke_early = Some(close_reason(frame.as_ref()));
                    }
                    break;
                }
                None => {
                    if !audio_done {
                        broke_early
                            .get_or_insert_with(|| "the provider dropped the connection".into());
                    }
                    break;
                }
                Some(Ok(_)) => {}
                Some(Err(e)) => {
                    broke_early.get_or_insert_with(|| format!("speech provider stream error: {e}"));
                    break;
                }
            },
        }

        // Once audio has stopped, give the provider a bounded window to flush.
        //
        // `tail` is owned out here rather than returned by `drain`, so a drain that
        // errors or runs out of time still leaves behind the segments it did read —
        // as a return value they went in the bin along with the last sentence spoken.
        if audio_done {
            let mut tail = Vec::new();
            match tokio::time::timeout(
                DRAIN_TIMEOUT,
                drain(&mut reader, &mut protocol, &events, &mut tail),
            )
            .await
            {
                Ok(Ok(())) => {}
                Ok(Err(e)) => {
                    log::warn!("stt drain error: {e}");
                    broke_early.get_or_insert_with(|| format!("{e}"));
                }
                Err(_) => log::warn!("stt drain timed out; using transcript so far"),
            }
            for segment in &tail {
                append_segment(&mut transcript, segment);
            }
            break;
        }
    }

    let _ = tokio::time::timeout(SEND_TIMEOUT, writer.close()).await;
    outcome(transcript, broke_early)
}

/// The rule every ending of a take obeys, pulled out so it is a test rather than a
/// promise: words beat failures. A stream that broke after recognising something
/// reports both; only a stream that broke with nothing to show is an error.
fn outcome(transcript: String, broke_early: Option<String>) -> Result<StreamOutcome> {
    let transcript = transcript.trim().to_string();
    match broke_early {
        Some(reason) if transcript.is_empty() => Err(anyhow!("{reason}")),
        incomplete => Ok(StreamOutcome {
            transcript,
            incomplete,
        }),
    }
}

#[cfg(test)]
mod outcome_tests {
    use super::outcome;

    /// Regression: a connection that died mid-take used to be reported as a bare
    /// error, taking with it every word the user had just watched appear on screen.
    #[test]
    fn a_stream_that_broke_after_recognising_words_still_hands_them_over() {
        let result = outcome("xin chào mọi người".into(), Some("connection dropped".into()))
            .expect("words already recognised are never thrown away");
        assert_eq!(result.transcript, "xin chào mọi người");
        assert!(result.incomplete.is_some(), "and the take is marked as cut short");
    }

    #[test]
    fn a_stream_that_broke_with_nothing_to_show_is_an_error() {
        assert!(outcome("   ".into(), Some("invalid api key".into())).is_err());
    }

    #[test]
    fn a_clean_take_is_not_marked_as_cut_short() {
        let result = outcome(" xin chào ".into(), None).expect("a clean take");
        assert_eq!(result.transcript, "xin chào");
        assert!(result.incomplete.is_none());
    }
}

/// Longest a key check is allowed to take. Every vendor answers a bad credential
/// within a second or two; this only has to stop a hung socket from hanging the UI.
const PROBE_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(15);

/// Opens a real stream, pushes a moment of silence through it, and closes.
///
/// Saving a speech key used to be a write with nothing on the other end, so a typo, a
/// revoked key or an out-of-credit account looked identical to success and only showed
/// up as a dictation that produced nothing. This runs the same path a real take does —
/// connect, authenticate, send the config frame, send PCM — so whatever the vendor
/// objects to is reported in its own words, at the moment the key is entered.
pub async fn probe(settings: &SttSettings, api_key: String) -> Result<()> {
    let protocol = build_protocol(settings, api_key);
    let (audio_tx, audio_rx) = mpsc::unbounded_channel::<Vec<u8>>();
    // Held, not dropped: `run_stream` sends interim results here and there is nothing
    // to display them, but a closed receiver would be a different code path than the
    // one a real take takes.
    let (event_tx, _events) = mpsc::unbounded_channel::<SttEvent>();

    // Vendors that authenticate lazily only complain once audio arrives, so send some.
    // 200 ms of silence clears the 50 ms floor with room to spare.
    let silence = vec![0u8; (TARGET_SAMPLE_RATE as usize / 5) * 2];
    let _ = audio_tx.send(silence);
    drop(audio_tx);

    tokio::time::timeout(PROBE_TIMEOUT, run_stream(protocol, audio_rx, event_tx))
        .await
        .map_err(|_| anyhow!("the provider did not answer within {PROBE_TIMEOUT:?}"))??;
    Ok(())
}

/// Human-readable version of a WebSocket close frame. Vendors put the actual
/// complaint — "invalid api key", "unknown model" — in the reason string.
fn close_reason(frame: Option<&tokio_tungstenite::tungstenite::protocol::CloseFrame>) -> String {
    match frame {
        Some(frame) if !frame.reason.is_empty() => {
            format!("the provider closed the stream: {} ({})", frame.reason, frame.code)
        }
        Some(frame) => format!("the provider closed the stream (code {})", frame.code),
        None => "the provider closed the stream without saying why".into(),
    }
}

/// Writes one frame, treating "the socket never accepted it" the same as a write error.
///
/// A TCP connection whose far end has gone away without a FIN accepts data until the
/// send buffer fills and then simply stops — the await never resolves either way. That
/// is indistinguishable from a broken socket as far as the take is concerned, so it is
/// reported as one instead of stalling the loop that reads results.
async fn send_bounded<S>(writer: &mut S, message: Message) -> Result<()>
where
    S: futures_util::Sink<Message> + Unpin,
    <S as futures_util::Sink<Message>>::Error: std::fmt::Display,
{
    match tokio::time::timeout(SEND_TIMEOUT, writer.send(message)).await {
        Ok(Ok(())) => Ok(()),
        Ok(Err(e)) => Err(anyhow!("{e}")),
        Err(_) => Err(anyhow!(
            "the socket stopped accepting audio for {}s",
            SEND_TIMEOUT.as_secs()
        )),
    }
}

#[cfg(test)]
mod send_tests {
    use super::*;
    use std::pin::Pin;
    use std::task::{Context, Poll};

    /// What a half-dead TCP connection looks like once the send buffer fills: it never
    /// accepts the frame and never reports an error either.
    struct StalledSink;

    impl futures_util::Sink<Message> for StalledSink {
        type Error = std::io::Error;

        fn poll_ready(self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
            Poll::Pending
        }
        fn start_send(self: Pin<&mut Self>, _: Message) -> Result<(), Self::Error> {
            Ok(())
        }
        fn poll_flush(self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
            Poll::Pending
        }
        fn poll_close(self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
            Poll::Pending
        }
    }

    /// Regression: an unbounded send sits in the same `select!` as the result reader,
    /// so a stalled write froze the entire take with the panel left mid-dictation.
    #[tokio::test(start_paused = true)]
    async fn a_socket_that_never_accepts_a_frame_fails_instead_of_hanging() {
        let result = send_bounded(&mut StalledSink, Message::Binary(vec![0; MIN_FRAME_BYTES])).await;
        assert!(result.is_err(), "a stalled write has to be reported, not awaited");
    }
}

type WsReader = futures_util::stream::SplitStream<
    tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>,
>;

/// Reads until the provider closes the socket, appending any remaining final text to
/// `tail`. Writes as it goes rather than returning a batch, so an error or a timeout
/// halfway through costs only the frames that never arrived.
async fn drain(
    reader: &mut WsReader,
    protocol: &mut Box<dyn WsProtocol>,
    events: &UnboundedSender<SttEvent>,
    tail: &mut Vec<String>,
) -> Result<()> {
    while let Some(msg) = reader.next().await {
        match msg {
            Ok(Message::Text(text)) => {
                for event in protocol.parse(&text)? {
                    if let SttEvent::Final(ref t) = event {
                        tail.push(t.clone());
                    }
                    let _ = events.send(event);
                }
            }
            Ok(Message::Close(_)) => break,
            Ok(_) => {}
            Err(e) => return Err(anyhow!("{e}")),
        }
    }
    Ok(())
}

/// Joins transcript segments with exactly one space between words.
///
/// Vendors are inconsistent about whether a segment carries its own leading space —
/// Soniox usually does, Deepgram never does — so the segment is normalised and the
/// separator decided here rather than trusting either convention.
pub(crate) fn append_segment(transcript: &mut String, segment: &str) {
    let segment = segment.trim();
    if segment.is_empty() {
        return;
    }
    let attaches_to_previous_word = segment.starts_with(|c: char| ",.!?;:".contains(c));
    if !transcript.is_empty() && !transcript.ends_with(' ') && !attaches_to_previous_word {
        transcript.push(' ');
    }
    transcript.push_str(segment);
}

/// Shared helper for vendors that authenticate with a plain header.
pub(crate) fn request_with_header(url: &str, name: &'static str, value: &str) -> Result<Request<()>> {
    let mut request = url
        .into_client_request()
        .with_context(|| format!("building websocket request for {url}"))?;
    request.headers_mut().insert(
        name,
        value.parse().context("invalid auth header value")?,
    );
    Ok(request)
}

#[cfg(test)]
mod frame_tests {
    use super::{MIN_FRAME_BYTES, TARGET_SAMPLE_RATE};

    /// AssemblyAI closes the socket with error 3007 below 50 ms and above 1000 ms.
    /// Frames are flushed as soon as they reach the minimum, so the ceiling only has to
    /// hold for one accumulated frame plus the microphone chunk that tipped it over.
    #[test]
    fn frame_size_sits_inside_every_vendors_accepted_range() {
        let ms = |bytes: usize| bytes as f64 / (TARGET_SAMPLE_RATE as f64 * 2.0) * 1000.0;
        assert!(ms(MIN_FRAME_BYTES) >= 50.0, "{} ms is too short", ms(MIN_FRAME_BYTES));
        // Worst case: a full frame that was one byte short, plus a generous 100 ms chunk.
        assert!(ms(MIN_FRAME_BYTES * 2) <= 1000.0);
    }
}

#[cfg(test)]
mod tests {
    use super::append_segment;

    #[test]
    fn joins_segments_with_a_single_space() {
        let mut t = String::new();
        append_segment(&mut t, "xin chào");
        append_segment(&mut t, "mọi người");
        assert_eq!(t, "xin chào mọi người");
    }

    #[test]
    fn does_not_space_before_punctuation() {
        let mut t = String::from("xin chào");
        append_segment(&mut t, ", bạn khỏe không");
        assert_eq!(t, "xin chào, bạn khỏe không");
    }

    #[test]
    fn normalises_a_vendor_supplied_leading_space_to_exactly_one() {
        let mut t = String::from("hello");
        append_segment(&mut t, " world");
        assert_eq!(t, "hello world");
    }

    /// Regression: a segment arriving with a leading space used to have that space
    /// stripped without a replacement being inserted, producing "tôisẽ".
    #[test]
    fn keeps_words_separated_across_segment_boundaries() {
        let mut t = String::new();
        append_segment(&mut t, "Xin chào, hôm nay tôi");
        append_segment(&mut t, " sẽ deploy cái API này");
        assert_eq!(t, "Xin chào, hôm nay tôi sẽ deploy cái API này");
    }
}
