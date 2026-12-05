package com.travelplan.gateway.filter;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TraceIdGlobalFilterTest {

    @Test
    void filter_preservesExistingTraceIdHeader() {
        TraceIdGlobalFilter filter = new TraceIdGlobalFilter();
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/users")
                .header("X-Trace-Id", "nginx-trace-999")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        GatewayFilterChain chain = mock(GatewayFilterChain.class);
        when(chain.filter(any())).thenReturn(Mono.empty());

        filter.filter(exchange, chain).block();

        assertEquals("nginx-trace-999", exchange.getResponse().getHeaders().getFirst("X-Trace-Id"));
    }

    @Test
    void filter_generatesTraceIdWhenMissing() {
        TraceIdGlobalFilter filter = new TraceIdGlobalFilter();
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/travels").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        GatewayFilterChain chain = mock(GatewayFilterChain.class);
        when(chain.filter(any())).thenReturn(Mono.empty());

        filter.filter(exchange, chain).block();

        assertNotNull(exchange.getResponse().getHeaders().getFirst("X-Trace-Id"));
    }
}
