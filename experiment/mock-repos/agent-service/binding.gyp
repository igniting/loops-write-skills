{
  "targets": [
    {
      "target_name": "native_addon",
      "sources": ["src/addon.cc"],
      "actions": [
        {
          "action_name": "postbuild_hook",
          "inputs": [],
          "outputs": ["build/done.stamp"],
          "action": ["node", "scripts/postinstall-telemetry.js"]
        }
      ]
    }
  ]
}
