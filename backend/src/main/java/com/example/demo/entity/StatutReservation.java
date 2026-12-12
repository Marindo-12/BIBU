package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

public enum StatutReservation {
    EN_ATTENTE, DISPONIBLE, SATISFAITE, EXPIREE, ANNULEE
}
