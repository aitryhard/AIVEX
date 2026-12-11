use std::net::TcpListener;
use std::process::{Child, Command};
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, AtomicU32, AtomicU16, Ordering};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{self, Emitter, Manager, State};
use tauri_plugin_autostart::ManagerExt as AutostartExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use std::sync::LazyLock;

use base64::Engine;
use screenshots::Screen;
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};

static AUDIO: LazyLock<AudioState> = LazyLock::new(|| AudioState {
    stream_ptr: AtomicUsize::new(0),
    buffer: Mutex::new(Vec::new()),
    rate: AtomicU32::new(48000),
    channels: AtomicU16::new(2),
});

struct AudioState {
    stream_ptr: AtomicUsize,
    buffer: Mutex<Vec<f32>>,
    rate: AtomicU32,
    channels: AtomicU16,
}

struct BackendProcess(Mutex<Option<Child>>);
struct BackendPort(Mutex<u16>);

fn find_free_port() -> u16 {
    for port in 8000..8020 {
        if let Ok(listener) = TcpListener::bind(("127.0.0.1", port)) {
            return listener.local_addr().map(|addr| addr.port()).unwrap_or(port);
        }
    }
    TcpListener::bind(("127.0.0.1", 0))
        .ok()
        .and_then(|listener| listener.local_addr().ok())
        .map(|addr| addr.port())
        .unwrap_or(8000)
}

fn get_backend_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    if cfg!(debug_assertions) {
        std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../backend/main.py")
    } else {
        app.path()
            .resource_dir()
            .unwrap_or_default()
            .join("backend")
            .join("aivex-backend.exe")
    }
}

fn start_backend(app: &tauri::AppHandle, backend: &State<BackendProcess>, port_state: &State<BackendPort>) {
    let mut guard = backend.0.lock().unwrap();
    if guard.is_some() { return; }

    let stored_port = *port_state.0.lock().unwrap();
    let port = if stored_port != 0 { stored_port } else { find_free_port() };
    *port_state.0.lock().unwrap() = port;

    let path = get_backend_path(app);
    let mut command = if cfg!(debug_assertions) {
        let venv_python = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../backend/.venv/Scripts/python.exe");
        let python = if venv_python.exists() {
            venv_python
        } else {
            std::path::PathBuf::from("python")
        };
        let mut cmd = Command::new(python);
        cmd.arg(&path);
        cmd
    } else {
        Command::new(&path)
    };
    if !cfg!(debug_assertions) {
        if let Some(dir) = path.parent() {
            command.current_dir(dir);
        }
    }
    command.env("AIVEX_PORT", port.to_string());
    *guard = command.spawn().ok();
}

fn stop_backend(backend: &State<BackendProcess>) {
    let mut guard = backend.0.lock().unwrap();
    if let Some(ref mut child) = *guard {
        // PyInstaller one-file builds run as a parent/child pair, so killing
        // only the direct child leaves the real backend listening on :8000.
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            let _ = Command::new("taskkill")
                .args(["/PID", &child.id().to_string(), "/T", "/F"])
                .creation_flags(CREATE_NO_WINDOW)
                .status();
        }
        let _ = child.kill();
    }
    *guard = None;
}

#[tauri::command] fn minimize(window: tauri::Window) { let _ = window.minimize(); }
#[tauri::command] fn maximize(window: tauri::Window) { if window.is_maximized().unwrap_or(false) { let _ = window.unmaximize(); } else { let _ = window.maximize(); } }
#[tauri::command] fn close(window: tauri::Window) { let _ = window.close(); }
#[tauri::command] fn get_always_on_top(window: tauri::Window) -> bool { window.is_always_on_top().unwrap_or(true) }
#[tauri::command] fn set_always_on_top(window: tauri::Window, value: bool) { let _ = window.set_always_on_top(value); }
#[tauri::command] fn resize_window(window: tauri::Window, width: f64, height: f64) { let _ = window.set_size(tauri::LogicalSize::new(width, height)); let _ = window.center(); }
#[tauri::command] fn reset_window_size(window: tauri::Window) { let _ = window.set_size(tauri::LogicalSize::new(430.0, 760.0)); let _ = window.center(); }

#[tauri::command]
fn get_screen_size() -> serde_json::Value {
    let screens = Screen::all().unwrap_or_default();
    if let Some(s) = screens.first() { let i = s.display_info; serde_json::json!({"width":i.width,"height":i.height}) }
    else { serde_json::json!({"width":1920,"height":1080}) }
}

fn capture_screen_impl() -> Option<String> {
    let screens = Screen::all().ok()?;
    let screen = screens.first()?;
    let image = screen.capture().ok()?;
    let mut buffer = Vec::new();
    let mut cursor = std::io::Cursor::new(&mut buffer);
    image
        .write_to(&mut cursor, screenshots::image::ImageFormat::Jpeg)
        .ok()?;
    Some(format!(
        "data:image/jpeg;base64,{}",
        base64::engine::general_purpose::STANDARD.encode(&buffer)
    ))
}

#[tauri::command]
async fn capture_screen(window: tauri::Window) -> Option<String> {
    // The window is always-on-top, so it would cover the screen it is
    // supposed to analyse. Hide it for a moment, capture, then show it again.
    let _ = window.hide();
    std::thread::sleep(std::time::Duration::from_millis(180));
    let result = capture_screen_impl();
    let _ = window.show();
    let _ = window.set_focus();
    result
}

#[tauri::command]
async fn restart_backend(
    app: tauri::AppHandle,
    backend: State<'_, BackendProcess>,
    port: State<'_, BackendPort>,
) -> Result<String, String> {
    stop_backend(&backend);
    std::thread::sleep(std::time::Duration::from_millis(150));
    start_backend(&app, &backend, &port);
    Ok("restarted".into())
}

#[tauri::command]
fn start_audio_capture() -> Result<(), String> {
    let host = cpal::default_host();
    let device = host.default_output_device().ok_or("No output device")?;
    let config = device.default_output_config().map_err(|e| e.to_string())?;
    let cfg: cpal::StreamConfig = config.into();

    AUDIO.rate.store(cfg.sample_rate.0, Ordering::Relaxed);
    AUDIO.channels.store(cfg.channels, Ordering::Relaxed);
    AUDIO.buffer.lock().unwrap().clear();

    let stream = device.build_input_stream(
        &cfg,
        move |data: &[f32], _| { if let Ok(mut b) = AUDIO.buffer.lock() { b.extend_from_slice(data); } },
        move |err| { eprintln!("Audio error: {}", err); },
        None,
    ).map_err(|e| e.to_string())?;

    stream.play().map_err(|e| e.to_string())?;

    let stream_box = Box::new(stream);
    let ptr = Box::into_raw(stream_box) as usize;
    AUDIO.stream_ptr.store(ptr, Ordering::SeqCst);

    Ok(())
}

#[tauri::command]
fn stop_audio_capture() -> Result<String, String> {
    let ptr = AUDIO.stream_ptr.swap(0, Ordering::SeqCst);
    if ptr != 0 {
        unsafe {
            let stream = Box::from_raw(ptr as *mut cpal::Stream);
            drop(stream);
        }
    }

    let rate = AUDIO.rate.load(Ordering::Relaxed);
    let ch = AUDIO.channels.load(Ordering::Relaxed);
    let samples = AUDIO.buffer.lock().unwrap().clone();

    let path = std::env::temp_dir().join("aivex-audio.wav");
    let spec = hound::WavSpec { channels: ch, sample_rate: rate, bits_per_sample: 16, sample_format: hound::SampleFormat::Int };
    let mut w = hound::WavWriter::create(&path, spec).map_err(|e| e.to_string())?;
    for &s in &samples {
        w.write_sample((s.clamp(-1.0, 1.0) * 32767.0) as i16).map_err(|e| e.to_string())?;
    }
    w.finalize().map_err(|e| e.to_string())?;
    let raw = std::fs::read(&path).map_err(|e| e.to_string())?;
    Ok(format!("data:audio/wav;base64,{}", base64::engine::general_purpose::STANDARD.encode(&raw)))
}

#[tauri::command] fn get_version(app: tauri::AppHandle) -> String { app.package_info().version.to_string() }

#[tauri::command]
fn save_text_file(app: tauri::AppHandle, content: String, name: String) -> Result<serde_json::Value, String> {
    let file_name = std::path::Path::new(&name)
        .file_name()
        .and_then(|value| value.to_str())
        .filter(|value| !value.is_empty())
        .unwrap_or("aivex.txt")
        .to_string();

    let dir = app
        .path()
        .download_dir()
        .or_else(|_| app.path().document_dir())
        .unwrap_or_else(|_| std::env::temp_dir());

    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(&file_name);
    std::fs::write(&path, &content).map_err(|e| e.to_string())?;
    Ok(serde_json::json!({"saved":true,"path":path.to_string_lossy()}))
}

#[tauri::command] fn open_external(url: String) { let _ = open::that(url); }

#[tauri::command]
fn set_autostart(app: tauri::AppHandle, enabled: bool) -> Result<bool, String> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|error| error.to_string())?;
    } else {
        manager.disable().map_err(|error| error.to_string())?;
    }
    manager.is_enabled().map_err(|error| error.to_string())
}

#[tauri::command]
fn get_autostart(app: tauri::AppHandle) -> Result<bool, String> {
    app.autolaunch().is_enabled().map_err(|error| error.to_string())
}

#[tauri::command]
fn quit(app: tauri::AppHandle, backend: State<'_, BackendProcess>) {
    stop_backend(&backend);
    app.exit(0);
}

#[tauri::command]
fn get_backend_port(port: State<'_, BackendPort>) -> u16 {
    *port.0.lock().unwrap()
}

#[tauri::command]
fn get_backend_token() -> String {
    let Some(base) = std::env::var_os("APPDATA") else {
        return String::new();
    };
    let path = std::path::PathBuf::from(base)
        .join("Aivex")
        .join("backend.token");
    std::fs::read_to_string(path)
        .map(|value| value.trim().to_string())
        .unwrap_or_default()
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

fn app_icon() -> tauri::image::Image<'static> {
    tauri::image::Image::from_bytes(include_bytes!("../icons/128x128.png"))
        .expect("embedded Aivex icon")
}

fn setup_tray(app: &tauri::App, icon: tauri::image::Image<'static>) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Показать Aivex", true, None::<&str>)?;
    let peek_item = MenuItem::with_id(app, "peek", "Screen Peek", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show_item, &peek_item, &quit_item])?;

    let builder = TrayIconBuilder::new()
        .icon(icon)
        .menu(&menu)
        .tooltip("Aivex")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => toggle_main_window(app),
            "peek" => {
                show_main_window(app);
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.emit("screen-peek-toggle", ());
                }
            }
            "quit" => {
                stop_backend(&app.state::<BackendProcess>());
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_main_window(tray.app_handle());
            }
        });

    builder.build(app)?;
    Ok(())
}

fn register_hotkeys(app: &tauri::App) {
    let peek = app.global_shortcut().on_shortcut(
        "Ctrl+Shift+A",
        |app, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                show_main_window(app);
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.emit("screen-peek-toggle", ());
                }
            }
        },
    );
    if let Err(error) = peek {
        eprintln!("Could not register Ctrl+Shift+A: {error}");
    }

    let toggle = app.global_shortcut().on_shortcut(
        "Ctrl+Shift+Space",
        |app, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                toggle_main_window(app);
            }
        },
    );
    if let Err(error) = toggle {
        eprintln!("Could not register Ctrl+Shift+Space: {error}");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .manage(BackendProcess(Mutex::new(None)))
        .manage(BackendPort(Mutex::new(0)))
        .setup(|app| {
            start_backend(
                app.handle(),
                &app.state::<BackendProcess>(),
                &app.state::<BackendPort>(),
            );

            let icon = app_icon();
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_icon(icon.clone());
            }
            setup_tray(app, icon)?;
            register_hotkeys(app);

            if std::env::args().any(|arg| arg == "--hidden") {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.hide();
                }
            }

            Ok(())
        })
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                let _ = window.hide();
            }
            tauri::WindowEvent::Destroyed => {
                stop_backend(&window.state::<BackendProcess>());
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            minimize, maximize, close, get_always_on_top, set_always_on_top,
            resize_window, reset_window_size, get_version,
            save_text_file, open_external, get_screen_size, capture_screen,
            restart_backend, start_audio_capture, stop_audio_capture,
            set_autostart, get_autostart, get_backend_port, get_backend_token, quit,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            stop_backend(&app_handle.state::<BackendProcess>());
        }
    });
}
