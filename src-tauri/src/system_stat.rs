use serde::Serialize;
use sysinfo::{CpuExt, DiskExt, System, SystemExt};
use tauri::command;
use log::info;

#[derive(Debug, Serialize)]
pub struct SystemSpecs {
    cpu_name: String,
    cpu_cores: usize,
    total_memory_mb: u64,
    available_memory_mb: u64,
    total_swap_mb: u64,
    available_swap_mb: u64,
}

#[derive(Debug, Serialize)]
pub struct SystemInfo {
    memory: MemoryInfo,
    cpu: CpuInfo,
    disk: DiskInfo,
}

#[derive(Debug, Serialize)]
pub struct MemoryInfo {
    total: u64,
    used: u64,
}

#[derive(Debug, Serialize)]
pub struct CpuInfo {
    usage: f32,
}

#[derive(Debug, Serialize)]
pub struct DiskInfo {
    total: u64,
    used: u64,
}

#[command]
pub fn get_system_specs() -> SystemSpecs {
    let mut system = System::new_all();
    system.refresh_all();
    
    let cpu_name = system.global_cpu_info().brand().to_string();
    let cpu_cores = system.cpus().len();
    let total_memory_mb = system.total_memory() / 1024;
    let available_memory_mb = {
        let available = system.available_memory() / 1024;
        if available == 0 {
            // Fallback to free_memory if available_memory is 0
            system.free_memory() / 1024
        } else {
            available
        }
    };
    let total_swap_mb = system.total_swap() / 1024;
    let available_swap_mb = system.free_swap() / 1024;
    
    // Log the fetched values
    info!("CPU Name: {}", cpu_name);
    info!("CPU Cores: {}", cpu_cores);
    info!("Total Memory (MB): {}", total_memory_mb);
    info!("Available Memory (MB): {}", available_memory_mb);
    
    SystemSpecs {
        cpu_name,
        cpu_cores,
        total_memory_mb,
        available_memory_mb,
        total_swap_mb,
        available_swap_mb,
    }
}

#[command]
pub fn get_system_info() -> String {
    let mut system = System::new_all();
    system.refresh_all();
    
    // Calculate memory info
    let total_memory = system.total_memory();
    let used_memory = total_memory - system.available_memory();
    
    // Get CPU usage (average of all cores)
    let cpu_usage = system.cpus().iter().map(|cpu| cpu.cpu_usage()).sum::<f32>() / system.cpus().len() as f32;
    
    // Get disk info (using the first disk as example)
    let mut total_disk = 0;
    let mut used_disk = 0;
    
    for disk in system.disks() {
        total_disk += disk.total_space();
        used_disk += disk.total_space() - disk.available_space();
    }
    
    let system_info = SystemInfo {
        memory: MemoryInfo {
            total: total_memory,
            used: used_memory,
        },
        cpu: CpuInfo {
            usage: cpu_usage,
        },
        disk: DiskInfo {
            total: total_disk,
            used: used_disk,
        },
    };
    
    info!("System info collected: Memory usage: {}/{} MB, CPU: {}%, Disk: {}/{} bytes", 
        used_memory / (1024 * 1024), 
        total_memory / (1024 * 1024), 
        cpu_usage, 
        used_disk, 
        total_disk);
    
    serde_json::to_string(&system_info).unwrap_or_else(|e| {
        let error_msg = format!("{{\"error\": \"{}\"}}", e);
        error_msg
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_get_system_specs() {
        let specs = get_system_specs();
        println!("{:?}", specs);
        
        // Check that CPU name is not empty
        assert!(!specs.cpu_name.is_empty(), "CPU name should not be empty");
        // Check that the number of CPU cores is greater than 0
        assert!(specs.cpu_cores > 0, "CPU cores should be greater than 0");
        // Check that total memory is greater than 0
        assert!(
            specs.total_memory_mb > 0,
            "Total memory should be greater than 0"
        );
    }
}
