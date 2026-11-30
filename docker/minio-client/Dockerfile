FROM alpine:3.21

RUN apk add --no-cache ca-certificates minio-client \
    && ln -s /usr/bin/mcli /usr/local/bin/mc

ENTRYPOINT ["/usr/bin/mc"]
