package org.slick.error;

public final class ApiErrors {

    private ApiErrors() {
    }

    public static class NotFoundException extends RuntimeException {
        public NotFoundException(String message) { super(message); }
    }

    public static class BadRequestException extends RuntimeException {
        public BadRequestException(String message) { super(message); }
    }

    public static class UnauthorizedException extends RuntimeException {
        public UnauthorizedException(String message) { super(message); }
    }

    public static class ConflictException extends RuntimeException {
        public ConflictException(String message) { super(message); }
    }

    public static class VersionConflictException extends ConflictException {
        public VersionConflictException() {
            super("This item was changed by another save. Reload and try again.");
        }
    }

    public static class UnprocessableException extends RuntimeException {
        public UnprocessableException(String message) { super(message); }
    }

    public static class TooManyRequestsException extends RuntimeException {
        private final long retryAfterSeconds;

        public TooManyRequestsException(String message, long retryAfterSeconds) {
            super(message);
            this.retryAfterSeconds = retryAfterSeconds;
        }

        public long getRetryAfterSeconds() { return retryAfterSeconds; }
    }

    public static class UpstreamException extends RuntimeException {
        public UpstreamException(String message, Throwable cause) { super(message, cause); }
    }
}
