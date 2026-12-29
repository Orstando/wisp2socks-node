const { client } = require("@mercuryworkshop/wisp-js/client");
const socks5server = require("socks5server");
const net = require("net");
const { pipeline, Writable } = require("stream");

const ws_url = "ws://localhost:5001/ws/";
const socks_host = "127.0.0.1";
const socks_port = 1080;

var wisp = new client.ClientConnection(ws_url, {wisp_version: 2});
var socks = socks5server.createSocksServer();

wisp.onopen = () => {
  console.log("wisp version:", wisp.wisp_version);
  console.log("udp enabled:", wisp.udp_enabled);
  console.log("motd:", wisp.server_motd);

  socks.on("tcp", (socket, address, port, CMD_REPLY) => {
    var wispstream = wisp.create_stream(address, port);

    // required to work
    // temporary location, move this to wisp's on connect later
    CMD_REPLY(socks5server.SOCKS_REPLY.SUCCEEDED);

    // wrapper
    const wispWritable = new Writable({
      write(chunk, encoding, callback) {
        wispstream.send(chunk);
        callback();
      },
    });

    pipeline(socket, wispWritable, (e) => {
      if (e) {
        console.log("pipeline err", e);
      } else {
        console.log("yay, pipelines!");
      }
    }

    wispstream.onmessage = (data) => {
      var text = new TextDecoder().decode(data);
      console.log("message from wisp:", text);
      socket.write(data);
    }
  })
  socks.on("udp", (socket, expectClientAddress, expectClientPort, CMD_REPLY) => {
    // later
  })
  socks.on("error", (e) => {
	console.error("socks server error:", e);
  })

  socks.listen(socks_port, socks_host);
}

wisp.onclose = () => {
  console.log("wisp closed");
}
