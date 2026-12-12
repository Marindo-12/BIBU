package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

public enum StatutExemplaire {
    DISPONIBLE, EMPRUNTE, RESERVE, PERDU, RETIRE
}
