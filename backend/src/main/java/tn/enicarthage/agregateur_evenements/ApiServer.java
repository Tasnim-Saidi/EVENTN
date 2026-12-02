package tn.enicarthage.agregateur_evenements;

import com.sun.net.httpserver.HttpServer;
import tn.enicarthage.agregateur_evenements.router.Router;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

public class ApiServer {

    private final HttpServer server;

    public ApiServer(int port) throws IOException {
        Router router = new Router();
        this.server = HttpServer.create(new InetSocketAddress(port), 0);
        this.server.createContext("/", router::dispatcher);
        // un thread virtuel par requete : les requetes ne se bloquent plus les unes les autres
        this.server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
    }

    public void demarrer() {
        server.start();
    }

    public void arreter() {
        server.stop(0);
    }
}
