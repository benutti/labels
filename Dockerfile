FROM python:3.14-slim

WORKDIR /app
COPY label_server.py /app/label_server.py
COPY index.html app.js styles.css manifest.json /app/
COPY assets /app/assets

RUN mkdir -p /app/saved_labels
EXPOSE 8766

CMD ["python", "-u", "/app/label_server.py"]
