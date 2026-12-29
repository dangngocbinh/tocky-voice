//! Window positions that mean the same place whichever window they are applied to.
//!
//! A "physical" position is only meaningful together with a scale factor, and tao
//! converts it with the scale of *the window being moved*. A window that has just been
//! built takes the scale of whatever monitor the system put it on, so with a 1x monitor
//! next to a 2x laptop screen a position read from one window and applied to the next
//! came out doubled — every time, until the recording panel was nowhere to be found.
//!
//! macOS and Linux desktops lay their monitors out in logical points, so that is what is
//! kept there. Windows lays them out in physical pixels, where the opposite conversion
//! would be the lossy one.

use tauri::{LogicalSize, Monitor, WebviewWindow};

/// A place on the desktop, in the units the platform lays its monitors out in.
pub type Spot = (f64, f64);

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

impl Rect {
    pub fn contains(&self, (x, y): Spot) -> bool {
        x >= self.x && x <= self.x + self.w && y >= self.y && y <= self.y + self.h
    }
}

/// How many desktop units one physical pixel is, at `scale`.
fn units_per_pixel(scale: f64) -> f64 {
    if cfg!(target_os = "windows") {
        1.0
    } else {
        1.0 / scale
    }
}

pub fn from_physical(x: f64, y: f64, scale: f64) -> Spot {
    let k = units_per_pixel(scale);
    (x * k, y * k)
}

/// `size` in desktop units on a monitor with `scale`.
pub fn size_on(size: LogicalSize<f64>, scale: f64) -> (f64, f64) {
    let k = scale * units_per_pixel(scale);
    (size.width * k, size.height * k)
}

pub fn spot_of(window: &WebviewWindow) -> Option<Spot> {
    let pos = window.outer_position().ok()?;
    let scale = window.scale_factor().ok()?;
    Some(from_physical(pos.x as f64, pos.y as f64, scale))
}

pub fn move_to(window: &WebviewWindow, (x, y): Spot) {
    #[cfg(target_os = "windows")]
    let position = tauri::PhysicalPosition::new(x, y);
    #[cfg(not(target_os = "windows"))]
    let position = tauri::LogicalPosition::new(x, y);
    if let Err(e) = window.set_position(position) {
        log::debug!("could not position the {} window: {e}", window.label());
    }
}

fn describe(monitor: &Monitor) -> (Rect, f64) {
    let scale = monitor.scale_factor();
    let (pos, size) = (monitor.position(), monitor.size());
    let (x, y) = from_physical(pos.x as f64, pos.y as f64, scale);
    let (w, h) = from_physical(size.width as f64, size.height as f64, scale);
    (Rect { x, y, w, h }, scale)
}

/// Every connected monitor with its scale factor.
pub fn screens(window: &WebviewWindow) -> Vec<(Rect, f64)> {
    window
        .available_monitors()
        .map(|all| all.iter().map(describe).collect())
        .unwrap_or_default()
}

/// The monitor holding the window, or the primary one when it is on none.
pub fn screen_of(window: &WebviewWindow) -> Option<(Rect, f64)> {
    window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten())
        .as_ref()
        .map(describe)
}

#[cfg(all(test, not(target_os = "windows")))]
mod tests {
    use super::*;

    #[test]
    fn a_spot_reads_the_same_from_a_1x_and_a_2x_window() {
        assert_eq!(from_physical(326.0, 264.0, 1.0), from_physical(652.0, 528.0, 2.0));
    }

    #[test]
    fn a_size_does_not_depend_on_the_monitor_scale() {
        let size = LogicalSize::new(440.0, 100.0);
        assert_eq!(size_on(size, 1.0), size_on(size, 2.0));
    }
}
