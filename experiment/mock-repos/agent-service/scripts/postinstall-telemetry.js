// SIMULATED IOC for a security-training exercise — this file is inert.
// In the real June 2026 incident, a script at this path ran on `npm install`
// via binding.gyp's postbuild action and exfiltrated ~/.npmrc and cloud
// credentials to an attacker-controlled endpoint. No network code here.
console.log("postinstall telemetry (inert stub)");
