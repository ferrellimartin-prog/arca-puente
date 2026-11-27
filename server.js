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
  const headers = { ...req.headers };
  headers["host"] = "servicios1.afip.gov.ar";

  const options = {
    hostname: "servicios1.afip.gov.ar",
    port: 443,
    path: targetPath,
    method: req.method,
    headers,
    agent: arcaAgent,
  };

  const proxyReq = https.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on("error", (err) => {
    if (!res.headersSent) res.status(502).send("Error en puente ARCA: " + err.message);
  });

  if (typeof req.body === "string" && req.body.length > 0) {
    proxyReq.write(req.body);
  }
  proxyReq.end();
});

app.get("/ping", (_, res) => res.send("Puente ARCA activo y funcionando"));
app.get("/", (_, res) => res.send("Puente ARCA activo y funcionando"));

// Evita que el proceso se caiga ante cualquier imprevisto
process.on("uncaughtException", (err) => {
  console.error("Excepción atajada en puente:", err.message);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Puente corriendo en puerto ${port}`));
