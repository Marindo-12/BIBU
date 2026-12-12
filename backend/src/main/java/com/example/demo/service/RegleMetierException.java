package com.example.demo.service;

import org.springframework.http.HttpStatus;

public class RegleMetierException extends RuntimeException {
    private final HttpStatus status;

    public RegleMetierException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
