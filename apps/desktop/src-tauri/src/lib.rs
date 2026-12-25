use std::io::{Read, Write};
use std::net::TcpListener;
use std::thread;

/// Starts a loopback-only HTTP listener on 127.0.0.1:41932 for local model runners.
/// Rejects any request missing the matching `X-Ripple-Token` header.
pub fn spawn_local_model_listener(secret_token: String) {
    thread::spawn(move || {
        let Ok(listener) = TcpListener::bind("127.0.0.1:41932") else {
            return;
        };

        for stream in listener.incoming().flatten() {
            let mut stream = stream;
            let mut buf = [0u8; 8192];
            let Ok(n) = stream.read(&mut buf) else {
                continue;
            };
            let req = String::from_utf8_lossy(&buf[..n]);
            let expected_header = format!("x-ripple-token: {}", secret_token.to_lowercase());
            let authorized = req
                .lines()
                .any(|line| line.trim().to_lowercase() == expected_header);

            let response = if authorized {
                "HTTP/1.1 202 Accepted\r\nContent-Length: 2\r\n\r\nok"
            } else {
                "HTTP/1.1 401 Unauthorized\r\nContent-Length: 12\r\n\r\nunauthorized"
            };
            let _ = stream.write_all(response.as_bytes());
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let token = std::env::var("RIPPLE_LOCAL_TOKEN").unwrap_or_else(|_| "ripple-local-dev".into());
    spawn_local_model_listener(token);

    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Ripple desktop");
}
