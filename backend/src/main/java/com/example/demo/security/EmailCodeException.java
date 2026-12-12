package com.example.demo.security;

import org.springframework.http.HttpStatus;

public class EmailCodeException extends RuntimeException {
    private final HttpStatus status;

    public EmailCodeException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
