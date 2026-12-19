//! `aero-campaign --help` prints usage instead of failing as an unknown mode.
use std::process::Command;

fn campaign(arg: &str) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_aero-campaign"))
        .arg(arg)
        .output()
        .expect("run aero-campaign")
}

#[test]
fn help_flags_print_usage_and_succeed() {
    for flag in ["--help", "-h", "help"] {
        let output = campaign(flag);
        let stdout = String::from_utf8_lossy(&output.stdout);
        let stderr = String::from_utf8_lossy(&output.stderr);
        assert_eq!(output.status.code(), Some(0), "{flag}: {stderr}");
        assert!(stdout.contains("usage: aero-campaign"), "{flag}: {stdout}");
        assert!(
            !stderr.contains("unknown campaign mode"),
            "{flag}: {stderr}"
        );
    }
}

#[test]
fn unknown_modes_are_still_rejected() {
    let output = campaign("bogus");
    assert_eq!(output.status.code(), Some(2));
    assert!(String::from_utf8_lossy(&output.stderr).contains("unknown campaign mode 'bogus'"));
}
