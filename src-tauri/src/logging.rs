use chrono::Local;
use log::{info, LevelFilter, Log, Metadata, Record};
use std::fs::{self, File, OpenOptions};
use std::io::{Error, ErrorKind, Write};
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::api::path::home_dir;
use std::sync::Once;

static LOGGER_INIT: Once = Once::new();
static mut LOG_DIR: Option<PathBuf> = None;

// Custom logger implementation
struct FileLogger {
    log_file: Mutex<File>,
}

impl FileLogger {
    fn new() -> Result<Self, std::io::Error> {
        // Use the log dir that was set during initialization
        let log_dir = unsafe {
            match LOG_DIR {
                Some(ref dir) => dir.clone(),
                None => {
                    // Fallback if log_dir wasn't initialized properly
                    let mut path = home_dir().unwrap_or_else(|| PathBuf::from("."));
                    path.push("com.synthailabs.localai");
                    path.push("logs");
                    path
                }
            }
        };

        // Create directory if it doesn't exist
        fs::create_dir_all(&log_dir)?;

        // Generate log filename with date
        let log_file_name = format!("app_{}.log", Local::now().format("%Y%m%d"));
        let log_file_path = log_dir.join(log_file_name);

        // Check available disk space before writing
        if let Err(e) = check_disk_space(&log_dir) {
            eprintln!("Disk space warning: {}", e);
            // Continue anyway but log the warning
        }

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

// Check if disk space is adequate
fn check_disk_space(path: &PathBuf) -> Result<(), std::io::Error> {
    // On Unix systems, use statvfs
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if let Ok(metadata) = fs::metadata(path) {
            // Unused but could be useful for future features
            let _dev = metadata.dev();
            
            // Use statfs to get filesystem stats
            let mut stat = std::mem::MaybeUninit::<libc::statfs>::uninit();
            let path_str = path.to_string_lossy();
            let c_path = std::ffi::CString::new(path_str.as_bytes()).unwrap();
            let ret = unsafe { libc::statfs(c_path.as_ptr(), stat.as_mut_ptr()) };
            
            if ret == 0 {
                let stat = unsafe { stat.assume_init() };
                // Available blocks * block size
                let free_space = (stat.f_bavail as u64) * (stat.f_bsize as u64);
                
                // Warn if less than 100MB available
                if free_space < 100 * 1024 * 1024 {
                    return Err(Error::new(
                        ErrorKind::Other,
                        format!("Low disk space: only {:.2} MB available", free_space as f64 / 1024.0 / 1024.0)
                    ));
                }
            }
        }
    }
    
    Ok(())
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
/// Call this before tauri::Builder to set up logging
pub fn init_logger() -> Result<(), log::SetLoggerError> {
    // Set up a default log directory
    let mut log_dir = home_dir().unwrap_or_else(|| PathBuf::from("."));
    log_dir.push("com.synthailabs.localai");
    log_dir.push("logs");
    
    // Store the log directory for use later
    unsafe {
        LOG_DIR = Some(log_dir);
    }
    
    // Initialize logger only once
    let mut result = Ok(());
    LOGGER_INIT.call_once(|| {
        match FileLogger::new() {
            Ok(logger) => {
                // Set maximum log level
                log::set_max_level(LevelFilter::Info);
                match log::set_boxed_logger(Box::new(logger)) {
                    Ok(_) => info!("Logging system initialized"),
                    Err(e) => {
                        eprintln!("Failed to set logger: {:?}", e);
                        result = Err(e);
                    }
                }
            }
            Err(e) => {
                eprintln!("Failed to initialize logger: {}", e);
                // Use a private instance of SetLoggerError as it doesn't have default()
                struct CustomError;
                impl From<CustomError> for log::SetLoggerError {
                    fn from(_: CustomError) -> Self {
                        unsafe { std::mem::transmute(()) }
                    }
                }
                result = Err(CustomError.into());
            }
        }
    });
    
    result
}

// Command to retrieve logs
#[tauri::command]
pub fn get_application_logs() -> Result<String, String> {
    // Get the log directory from our global variable
    let log_dir = unsafe {
        match LOG_DIR {
            Some(ref dir) => dir.clone(),
            None => {
                // Fallback if log_dir wasn't initialized properly
                let mut path = home_dir().unwrap_or_else(|| PathBuf::from("."));
                path.push("com.synthailabs.localai");
                path.push("logs");
                path
            }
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