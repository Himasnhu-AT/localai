// filepath: /Users/himanshu/codes/localai/src-tauri/src/logging.rs
use chrono::Local;
use log::{debug, error, info, trace, warn, LevelFilter, Log, Metadata, Record};
use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::api::path::{app_log_dir, home_dir};

// Custom logger implementation
struct FileLogger {
    log_file: Mutex<File>,
}

impl FileLogger {
    fn new() -> Result<Self, std::io::Error> {
        // Create log directory structure in com.synthailabs.localai
        let log_dir = match app_log_dir("com.synthailabs.localai") {
            Some(dir) => dir,
            None => {
                let mut path = home_dir().unwrap_or_else(|| PathBuf::from("."));
                path.push(".com.synthailabs.localai");
                path.push("logs");
                path
            }
        };

        // Create directory if it doesn't exist
        fs::create_dir_all(&log_dir)?;

        // Generate log filename with date
        let log_file_name = format!("app_{}.log", Local::now().format("%Y%m%d"));
        let log_file_path = log_dir.join(log_file_name);

        // Open log file with append mode
        let file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(log_file_path)?;

        Ok(FileLogger {
            log_file: Mutex::new(file),
        })
    }
}

impl Log for FileLogger {
    fn enabled(&self, metadata: &Metadata) -> bool {
        metadata.level() <= log::max_level()
    }

    fn log(&self, record: &Record) {
        if self.enabled(record.metadata()) {
            // Format: [2023-05-14 15:45:23][INFO] Message
            let log_entry = format!(
                "[{}][{}] {}\n",
                Local::now().format("%Y-%m-%d %H:%M:%S"),
                record.level(),
                record.args()
            );

            // Write to log file
            if let Ok(mut file) = self.log_file.lock() {
                if let Err(e) = file.write_all(log_entry.as_bytes()) {
                    eprintln!("Error writing to log file: {}", e);
                }
            }

            // Also print to console in debug mode
            #[cfg(debug_assertions)]
            println!("{}", log_entry.trim_end());
        }
    }

    fn flush(&self) {
        if let Ok(mut file) = self.log_file.lock() {
            let _ = file.flush();
        }
    }
}

/// Initialize the logging system
pub fn init_logger() -> Result<(), log::SetLoggerError> {
    match FileLogger::new() {
        Ok(logger) => {
            // Set maximum log level
            log::set_max_level(LevelFilter::Info);
            log::set_boxed_logger(Box::new(logger))?;
            info!("Logging system initialized");
            Ok(())
        }
        Err(e) => {
            eprintln!("Failed to initialize logger: {}", e);
            Err(log::SetLoggerError::new())
        }
    }
}

// Command to retrieve logs
#[tauri::command]
pub fn get_application_logs() -> Result<String, String> {
    // Get the log directory
    let log_dir = match app_log_dir("com.synthailabs.localai") {
        Some(dir) => dir,
        None => {
            let mut path = home_dir().unwrap_or_else(|| PathBuf::from("."));
            path.push(".com.synthailabs.localai");
            path.push("logs");
            path
        }
    };

    // Generate log filename with date (current day's log)
    let log_file_name = format!("app_{}.log", Local::now().format("%Y%m%d"));
    let log_file_path = log_dir.join(log_file_name);

    // Read log file content
    match fs::read_to_string(log_file_path) {
        Ok(content) => Ok(content),
        Err(e) => Err(format!("Failed to read log file: {}", e)),
    }
}