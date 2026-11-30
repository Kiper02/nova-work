FROM alpine:3.21

RUN apk add --no-cache ca-certificates minio \
    && mkdir -p /data

EXPOSE 9000 9001

VOLUME ["/data"]

ENTRYPOINT ["/usr/bin/minio"]
