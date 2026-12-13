package com.example.demo.web;

import com.example.demo.service.RegleMetierException;
import com.example.demo.service.ImportOuvrageService.ImportValidationException;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GestionErreurs {

    @ExceptionHandler(RegleMetierException.class)
    public ProblemDetail regleMetier(RegleMetierException e) {
        return ProblemDetail.forStatusAndDetail(e.getStatus(), e.getMessage());
    }

    @ExceptionHandler(ImportValidationException.class)
    public ProblemDetail importInvalide(ImportValidationException e) {
        ProblemDetail detail = ProblemDetail.forStatusAndDetail(
                org.springframework.http.HttpStatus.BAD_REQUEST, e.getMessage());
        detail.setProperty("errors", e.getErreurs());
        return detail;
    }
}
