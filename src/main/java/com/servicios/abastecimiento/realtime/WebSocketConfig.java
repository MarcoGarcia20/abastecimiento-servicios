package com.servicios.abastecimiento.realtime;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final RealtimeWebSocketHandler realtimeWebSocketHandler;

    public WebSocketConfig(RealtimeWebSocketHandler realtimeWebSocketHandler) {
        this.realtimeWebSocketHandler = realtimeWebSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(realtimeWebSocketHandler, "/ws/realtime")
                .setAllowedOriginPatterns(
                        "http://localhost:*",
                        "http://127.0.0.1:*",
                        "https://logistica360-82b0.onrender.com",
                        "https://*.onrender.com",
                        "https://logistica360.me",
                        "https://www.logistica360.me",
                        "https://*.duckdns.org",
                        "http://*.compute-1.amazonaws.com",
                        "http://18.234.41.141"
                );
    }

    @Bean
    public ServletServerContainerFactoryBean createWebSocketContainer() {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        // Soporta difusión en vivo de notas de voz, imágenes y PDFs sin cortar el socket
        container.setMaxTextMessageBufferSize(2_600_000);
        container.setMaxBinaryMessageBufferSize(2_600_000);
        return container;
    }
}
