# Log tail

`mcagi tail` follows the live server log with filters and severity color:

    mcagi tail                  ← .server/logs/latest.log (running server)
    mcagi tail --boot           ← .server/server.log (mcagi boot sessions)
    mcagi tail --mcagi          ← only [mcagi] lines (cyan)
    mcagi tail --errors         ← Error in / op failed / Exceptions (red)
    mcagi tail --grep "squad#0"
    mcagi tail --from-start     ← replay the whole file first

Two logs exist and they are not the same file: headless/`boot` runs write
`.server/server.log`; a live server writes `.server/logs/latest.log`
(rotating to `logs/debug-*.log.gz`). `--boot` picks the first, the default
picks the second.

The `--errors` preset matches the failure classes this project actually
produces: fail-open op errors, KubeJS `Error in` handler crashes, and
NeoForge payload rejections (`may not be sent`).