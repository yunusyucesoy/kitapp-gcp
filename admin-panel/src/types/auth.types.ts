import { Role } from './enums';

export interface LoginRequest {
    identifier: string; // email or username
    password: string;
}

export interface LoginResponse {
    accessToken: string;
    refreshToken: string;
    type: string;
    expiresIn: number;
    userId: number;
    username: string;
    email: string;
    role: Role;
    emailVerificationMessage: string | null;
}

export interface User {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    username: string;
    role: Role;
}

export interface RefreshTokenResponse {
    accessToken: string;
    refreshToken: string;
    userId: number;
    username: string;
    email: string;
    role: string;
}
