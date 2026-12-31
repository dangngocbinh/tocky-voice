//! Which TinyASR model serves which language, pinned by revision and SHA-256.
//!
//! Generated from the Hugging Face tree of the pinned revision. Moving to a newer
//! model means changing [`REVISION`] and every hash together.

pub const REVISION: &str = "0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239";

#[derive(Debug, PartialEq, Eq)]
pub struct ModelFile {
    pub name: &'static str,
    pub sha256: &'static str,
    pub bytes: u64,
}

/// Voice activity detector, shared by every language.
pub const VAD: ModelFile = ModelFile {
    name: "silero_vad.onnx.gz",
    sha256: "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
    bytes: 1936861,
};

pub const AM: ModelFile = ModelFile {
    name: "am.tzf.gz",
    sha256: "51a75b6df8bdc1b1d220015c5a9849499dfe63b8e1c59b7e9d4fa5777f6bb827",
    bytes: 36730123,
};
pub const AR: ModelFile = ModelFile {
    name: "ar.tzf.gz",
    sha256: "ab77dcb6a17fd2b4b0d0ecf1534f6b1147ab28dbabcd6e5a4c4340bdd5eeb4e3",
    bytes: 31288180,
};
pub const BE: ModelFile = ModelFile {
    name: "be.tzf.gz",
    sha256: "550c75a2e67f7d9a8f9a294a30d174ea3d4e6823035ce7905581f034c406f744",
    bytes: 36771925,
};
pub const BG_SR_HR_BS_SL_MK: ModelFile = ModelFile {
    name: "bg-sr-hr-bs-sl-mk.tzf.gz",
    sha256: "5a0818f88129b4ca15a6e5684901329a056661d9b8b8025d69ac8bb242d9d189",
    bytes: 36792910,
};
pub const BN: ModelFile = ModelFile {
    name: "bn.tzf.gz",
    sha256: "acf676cdf33b97072f83224a5af7af105f1a4d86d7e448b6a4afc5d387cba791",
    bytes: 35834382,
};
pub const EL: ModelFile = ModelFile {
    name: "el.tzf.gz",
    sha256: "d3f8672c1908d2bcc34c92ee33b32ea89deea0c0e94559b923d5b4a7f3cc2361",
    bytes: 35845004,
};
pub const EN_ES_IT_PT: ModelFile = ModelFile {
    name: "en-es-it-pt.tzf.gz",
    sha256: "7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20",
    bytes: 32201841,
};
pub const EN_FA: ModelFile = ModelFile {
    name: "en-fa.tzf.gz",
    sha256: "026ec5da9f9eede7619f2c18e1fe2766a389dd6368f998572d2edc7cb9e36411",
    bytes: 30111631,
};
pub const EN_KM: ModelFile = ModelFile {
    name: "en-km.tzf.gz",
    sha256: "3c967ecf85208ef859f8610084df306b844f01a82f072aeda1413f960774d590",
    bytes: 30127841,
};
pub const EN_RU_UK: ModelFile = ModelFile {
    name: "en-ru-uk.tzf.gz",
    sha256: "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53",
    bytes: 33400935,
};
pub const FA: ModelFile = ModelFile {
    name: "fa.tzf.gz",
    sha256: "88dce8f9af55e337f325834222808017fe5764a35e5a8ac52375b4779808e71f",
    bytes: 35815690,
};
pub const FR_DE: ModelFile = ModelFile {
    name: "fr-de.tzf.gz",
    sha256: "bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226",
    bytes: 32274593,
};
pub const GU_BN_PA_SI_OR_AS: ModelFile = ModelFile {
    name: "gu-bn-pa-si-or-as.tzf.gz",
    sha256: "5199fb8981ed019731d7baa1b078043607814b9c10ee76f0ef741a4583d9c83d",
    bytes: 38290793,
};
pub const HE: ModelFile = ModelFile {
    name: "he.tzf.gz",
    sha256: "dcda824d137c690816796803af6dfccaab82beb3a1d9387e446803b12aa2d365",
    bytes: 37799563,
};
pub const HI_MR_UR: ModelFile = ModelFile {
    name: "hi-mr-ur.tzf.gz",
    sha256: "e3e961db0dfb0fc7508b70015280a1e7aae97d5a458840ca08b7d475e59a94ed",
    bytes: 31845582,
};
pub const HU_FI_ET: ModelFile = ModelFile {
    name: "hu-fi-et.tzf.gz",
    sha256: "1a9748a89206e1dd0d34111d36e9c26e6ce81118da9258287601adcaaebca353",
    bytes: 37774766,
};
pub const ID_MS: ModelFile = ModelFile {
    name: "id-ms.tzf.gz",
    sha256: "5f4dc3a9a59b4ffbac3dfcef3cbd487c1859cb3967f38c1400e7a85230ae7eac",
    bytes: 31307736,
};
pub const JA: ModelFile = ModelFile {
    name: "ja.tzf.gz",
    sha256: "a45ae9ceefd835f445129186d305162ee40a2c7603b2c8bd762e4a51cbb303d7",
    bytes: 38764152,
};
pub const KA_HY: ModelFile = ModelFile {
    name: "ka-hy.tzf.gz",
    sha256: "28977ea8f4dae34968e1bc8f717dc8c34773fdbad97e5991c4fa369e22e5d73b",
    bytes: 36813389,
};
pub const KK_KY: ModelFile = ModelFile {
    name: "kk-ky.tzf.gz",
    sha256: "9af0bc3bb49824d7c5e02a9f81118b19d5d8984af75479a8ab18e8e0ccc7bd12",
    bytes: 37766858,
};
pub const KO: ModelFile = ModelFile {
    name: "ko.tzf.gz",
    sha256: "90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0",
    bytes: 37771646,
};
pub const KU: ModelFile = ModelFile {
    name: "ku.tzf.gz",
    sha256: "142e1985f19571e75761fecd7d40d27d67f6c21090e4245cdebbb28205b08ae8",
    bytes: 36787158,
};
pub const LT_LV: ModelFile = ModelFile {
    name: "lt-lv.tzf.gz",
    sha256: "908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991",
    bytes: 36807639,
};
pub const MN: ModelFile = ModelFile {
    name: "mn.tzf.gz",
    sha256: "4ad0c074a4996f2e7de27a96504b5967fb53dc218b1c701c7c7b34d87f50f295",
    bytes: 36715471,
};
pub const MY: ModelFile = ModelFile {
    name: "my.tzf.gz",
    sha256: "d0deec7b8c745e5f66424c3b98e745d300b0c5f881372a040216dfcbdffda7ce",
    bytes: 35838550,
};
pub const NL_SV_NO_DA_IS_AF: ModelFile = ModelFile {
    name: "nl-sv-no-da-is-af.tzf.gz",
    sha256: "f3953e13b986071c11fc333ae6d9ca973fc0a67e9364fb5203e4ac7082e8d234",
    bytes: 38278216,
};
pub const PL_CS_SK: ModelFile = ModelFile {
    name: "pl-cs-sk.tzf.gz",
    sha256: "66ecf9a7b787e9dc77e8b1eb56357e38f309101ea8c531825b34961f8da891fd",
    bytes: 31813763,
};
pub const RO_SQ: ModelFile = ModelFile {
    name: "ro-sq.tzf.gz",
    sha256: "3ded1e7a2330cf38ebabbf1521d90f91ab6f3c32fbf01be009910fc190546d91",
    bytes: 36809390,
};
pub const TA_TE_KN_ML: ModelFile = ModelFile {
    name: "ta-te-kn-ml.tzf.gz",
    sha256: "650a602c38c3472f0edc7aed79419fa059dc1b8887dc2e49e2333503add04853",
    bytes: 38749394,
};
pub const TG: ModelFile = ModelFile {
    name: "tg.tzf.gz",
    sha256: "362f72d70df36b7c7dfeb78b440165d2c3035468dcb39eed0997aa371ebe2f69",
    bytes: 36742394,
};
pub const TH_LO: ModelFile = ModelFile {
    name: "th-lo.tzf.gz",
    sha256: "0293cfe94a3a344c308365e348570427d6436f7bcc737da961d69eedc4c2b7d8",
    bytes: 36804870,
};
pub const TK: ModelFile = ModelFile {
    name: "tk.tzf.gz",
    sha256: "17c8a03f92f6a80f3d20536fea81b685b8fe801f7b2226c767cf0f27fb27c967",
    bytes: 36778359,
};
pub const TR_AZ: ModelFile = ModelFile {
    name: "tr-az.tzf.gz",
    sha256: "8c24de3262e4615cb0734a32be7ebf9e48eaddf60d9a9bfd4f95d16bb0691a78",
    bytes: 31313496,
};
pub const TT_BA: ModelFile = ModelFile {
    name: "tt-ba.tzf.gz",
    sha256: "3417ec872ce7cd9fff0935534a01d788d05b66d5c3e1b6c84f2b46d020442052",
    bytes: 37754681,
};
pub const UZ: ModelFile = ModelFile {
    name: "uz.tzf.gz",
    sha256: "28593eb4d94907077162a508c3953913e25ee1ae7e1c49888812e86e4a955546",
    bytes: 34192838,
};
pub const VI: ModelFile = ModelFile {
    name: "vi.tzf.gz",
    sha256: "57435cb0ccc03aabd571b15fe550dcb5474f7abc75d4e7f541aaa7d5cf6d25fe",
    bytes: 36794068,
};
pub const YUE: ModelFile = ModelFile {
    name: "yue.tzf.gz",
    sha256: "8e7cce5aed5c546930259bb7f0eb5073b72194c2a403775b5b30e00c32fec29e",
    bytes: 39728127,
};
pub const ZH: ModelFile = ModelFile {
    name: "zh.tzf.gz",
    sha256: "533cd1ccf30fc6f4e0308dfa81f80f0323bacc51a927c1850a24e7a8e176bb59",
    bytes: 37248428,
};

/// Language code to recognizer, sorted by code.
pub const LANGUAGES: &[(&str, &ModelFile)] = &[
    ("af", &NL_SV_NO_DA_IS_AF),
    ("am", &AM),
    ("ar", &AR),
    ("as", &GU_BN_PA_SI_OR_AS),
    ("az", &TR_AZ),
    ("ba", &TT_BA),
    ("be", &BE),
    ("bg", &BG_SR_HR_BS_SL_MK),
    ("bn", &BN),
    ("bs", &BG_SR_HR_BS_SL_MK),
    ("cs", &PL_CS_SK),
    ("da", &NL_SV_NO_DA_IS_AF),
    ("de", &FR_DE),
    ("el", &EL),
    // Several shared models carry English; this is the one without a minority partner.
    ("en", &EN_ES_IT_PT),
    ("es", &EN_ES_IT_PT),
    ("et", &HU_FI_ET),
    ("fa", &FA),
    ("fi", &HU_FI_ET),
    ("fr", &FR_DE),
    ("gu", &GU_BN_PA_SI_OR_AS),
    ("he", &HE),
    ("hi", &HI_MR_UR),
    ("hr", &BG_SR_HR_BS_SL_MK),
    ("hu", &HU_FI_ET),
    ("hy", &KA_HY),
    ("id", &ID_MS),
    ("is", &NL_SV_NO_DA_IS_AF),
    ("it", &EN_ES_IT_PT),
    ("ja", &JA),
    ("ka", &KA_HY),
    ("kk", &KK_KY),
    ("km", &EN_KM),
    ("kn", &TA_TE_KN_ML),
    ("ko", &KO),
    ("ku", &KU),
    ("ky", &KK_KY),
    ("lo", &TH_LO),
    ("lt", &LT_LV),
    ("lv", &LT_LV),
    ("mk", &BG_SR_HR_BS_SL_MK),
    ("ml", &TA_TE_KN_ML),
    ("mn", &MN),
    ("mr", &HI_MR_UR),
    ("ms", &ID_MS),
    ("my", &MY),
    ("nl", &NL_SV_NO_DA_IS_AF),
    ("no", &NL_SV_NO_DA_IS_AF),
    ("or", &GU_BN_PA_SI_OR_AS),
    ("pa", &GU_BN_PA_SI_OR_AS),
    ("pl", &PL_CS_SK),
    ("pt", &EN_ES_IT_PT),
    ("ro", &RO_SQ),
    ("ru", &EN_RU_UK),
    ("si", &GU_BN_PA_SI_OR_AS),
    ("sk", &PL_CS_SK),
    ("sl", &BG_SR_HR_BS_SL_MK),
    ("sq", &RO_SQ),
    ("sr", &BG_SR_HR_BS_SL_MK),
    ("sv", &NL_SV_NO_DA_IS_AF),
    ("ta", &TA_TE_KN_ML),
    ("te", &TA_TE_KN_ML),
    ("tg", &TG),
    ("th", &TH_LO),
    ("tk", &TK),
    ("tr", &TR_AZ),
    ("tt", &TT_BA),
    ("uk", &EN_RU_UK),
    ("ur", &HI_MR_UR),
    ("uz", &UZ),
    ("vi", &VI),
    ("yue", &YUE),
    ("zh", &ZH),
];

/// The recognizer for a language code (`vi`, or `vi-VN`), if TinyASR covers it.
pub fn model_for(language: &str) -> Option<&'static ModelFile> {
    let base = language.split(['-', '_']).next().unwrap_or_default().to_ascii_lowercase();
    LANGUAGES.iter().find(|(code, _)| *code == base).map(|(_, file)| *file)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_dedicated_model_wins_over_a_shared_one() {
        assert_eq!(model_for("bn"), Some(&BN));
        assert_eq!(model_for("fa"), Some(&FA));
        assert_eq!(model_for("en-US"), Some(&EN_ES_IT_PT));
    }

    #[test]
    fn an_uncovered_language_has_no_model() {
        assert_eq!(model_for("sw"), None);
        assert_eq!(model_for(""), None);
    }
}
