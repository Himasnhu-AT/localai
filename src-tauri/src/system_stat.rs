// use serde::Serialize;
// use sysinfo::{CpuExt, System, SystemExt};
// use tauri::command;

// #[derive(Debug, Serialize)]
// pub struct SystemSpecs {
//     cpu_name: String,
//     cpu_cores: usize,
//     total_memory_mb: u64,
//     available_memory_mb: u64,
//     total_swap_mb: u64,
//     available_swap_mb: u64,
// }

// #[command]
// pub fn get_system_specs() -> SystemSpecs {
//     let mut system = System::new_all();
//     system.refresh_all();

//     let cpu_name = system.global_cpu_info().brand().to_string();
//     let cpu_cores = system.cpus().len();
//     let total_memory_mb = system.total_memory() / 1024;
//     let available_memory_mb = {
//         let available = system.available_memory() / 1024;
//         if available == 0 {
//             // Fallback to free_memory if available_memory is 0
//             system.free_memory() / 1024
//         } else {
//             available
//         }
//     };
//     let total_swap_mb = system.total_swap() / 1024;
//     let available_swap_mb = system.free_swap() / 1024;

//     // Log the fetched values
//     println!("CPU Name: {}", cpu_name);
//     println!("CPU Cores: {}", cpu_cores);
//     println!("Total Memory (MB): {}", total_memory_mb);
//     println!("Available Memory (MB): {}", available_memory_mb);
//     println!("Total Swap (MB): {}", total_swap_mb);
//     println!("Available Swap (MB): {}", available_swap_mb);

//     SystemSpecs {
//         cpu_name,
//         cpu_cores,
//         total_memory_mb,
//         available_memory_mb,
//         total_swap_mb,
//         available_swap_mb,
//     }
// }

// #[cfg(test)]
// mod tests {
//     use super::*;

//     #[test]
//     fn test_get_system_specs() {
//         let specs = get_system_specs();
//         println!("{:?}", specs);

//         // Check that CPU name is not empty
//         assert!(!specs.cpu_name.is_empty(), "CPU name should not be empty");

//         // Check that the number of CPU cores is greater than 0
//         assert!(specs.cpu_cores > 0, "CPU cores should be greater than 0");

//         // Check that total memory is greater than 0
//         assert!(
//             specs.total_memory_mb > 0,
//             "Total memory should be greater than 0"
//         );

//         // Check that available memory is greater than 0
//         assert!(
//             specs.available_memory_mb > 0,
//             "Available memory should be greater than 0"
//         );

//         // Check that total swap is greater than or equal to 0
//         assert!(
//             specs.total_swap_mb >= 0,
//             "Total swap should be greater than or equal to 0"
//         );

//         // Check that available swap is greater than or equal to 0
//         assert!(
//             specs.available_swap_mb >= 0,
//             "Available swap should be greater than or equal to 0"
//         );

//         // Check that GPU name is either None or not empty
//         // if let Some(gpu_name) = &specs.gpu_name {
//         //     assert!(
//         //         !gpu_name.is_empty(),
//         //         "GPU name should not be empty if present"
//         //     );
//         // }

//         // Check that GPU VRAM is either None or greater than 0
//         // if let Some(gpu_vram_mb) = specs.gpu_vram_mb {
//         //     assert!(
//         //         gpu_vram_mb > 0,
//         //         "GPU VRAM should be greater than 0 if present"
//         //     );
//         // }
//     }
// }
