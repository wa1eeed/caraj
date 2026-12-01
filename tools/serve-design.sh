#!/usr/bin/env bash
# Serve the design files locally. Open http://localhost:8765/Login.dc.html
# Force a state:  http://localhost:8765/AppCheckout.dc.html?state={"paid":true}
cd "$(dirname "$0")/../design-source" && python3 -m http.server 8765
