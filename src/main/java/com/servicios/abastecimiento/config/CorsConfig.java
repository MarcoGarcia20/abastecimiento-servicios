package com.servicios.abastecimiento.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Configura CORS para desarrollo (Vite :5173) y el interceptor de autorización por roles.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final RoleAuthorizationInterceptor roleAuthorizationInterceptor;

    public CorsConfig(RoleAuthorizationInterceptor roleAuthorizationInterceptor) {
        this.roleAuthorizationInterceptor = roleAuthorizationInterceptor;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns(
                        "http://localhost:*",
                        "http://127.0.0.1:*",
                        "https://logistica360-82b0.onrender.com",
                        "https://*.onrender.com",
                        "https://logistica360.duckdns.org",
                        "https://*.duckdns.org",
                        "https://logistica360.me",
                        "https://www.logistica360.me",
                        "http://*.compute-1.amazonaws.com",
                        "http://18.234.41.141"
                )
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("Authorization", "Content-Type", "Accept", "X-Requested-With");
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(roleAuthorizationInterceptor)
                .addPathPatterns("/api/vales/**", "/api/admin/**", "/api/inteligencia/**", "/api/chat/**");
    }
}
