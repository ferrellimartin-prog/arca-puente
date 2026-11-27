const express = require("express");
const https = require("https");
const app = express();

app.use(express.text({ type: "*/*", limit: "10mb" }));

// Agente con compatibilidad para los cifrados anteriores de ARCA
const arcaAgent = new https.Agent({
  ciphers: "DEFAULT@SECLEVEL=1",
});

app.all("/wsfe/*", (req, res) => {
  const targetPath = req.url.replace(/^\/wsfe/, "") || "/wsfev1/service.asmx";
  const options = {
    hostname: "servicios1.afip.gov.ar",
    port: 443,
    path: targetPath,
    method: req.method,
    headers: {
      ...req.headers,
      host: "servicios1.afip.gov.ar",
    },
    agent: arcaAgent,
  };

  const proxyReq = https.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on("error", (err) => {
    res.status(500).send("Error en puente ARCA: " + err.message);
  });

  if (req.body) {
    proxyReq.write(req.body);
  }
  proxyReq.end();
});

app.get("/ping", (_, res) => res.send("Puente ARCA activo y funcionando"));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Puente corriendo en puerto ${port}`));
