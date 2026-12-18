#!/bin/sh
# Prueba de punta a punta en Linux con xvfb. End-to-end test on Linux with xvfb.
# BC_STEPS="5" BC_DATA=/tmp/bc-e2e sh test/e2e.sh   repite solo un paso / reruns one step
unset NODE_OPTIONS
export BC_DATA=${BC_DATA:-$(mktemp -d)}
echo "datos: $BC_DATA"
fail=0
for s in ${BC_STEPS:-1 2 3 4 5 6}; do
  BC_STEP=$s xvfb-run -a -s "-screen 0 1440x900x24" npx electron --no-sandbox ${BC_PROXY:+--proxy-server=$BC_PROXY} test/e2e-main.js > /tmp/bc-e2e-$s.log 2>&1 || fail=1
  grep '\[e2e\]' /tmp/bc-e2e-$s.log
done
if grep -rla -e 'Diario' -e 'Texto que se va' "$BC_DATA"; then echo "FALLA: texto legible en disco"; exit 1; fi
echo "carpeta de datos sin texto legible"
exit $fail
