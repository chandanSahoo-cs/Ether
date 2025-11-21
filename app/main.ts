import * as net from "net";

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

// Uncomment the code below to pass the first stage
const server: net.Server = net.createServer((connection: net.Socket) => {
	console.log("Client connected");
	
	connection.on("data",(data:Buffer)=>{
		const message = data.toString().trim();
		console.log("Raw message recieved: ", JSON.stringify(message));
		
	})
});

server.listen(6379, "127.0.0.1");
