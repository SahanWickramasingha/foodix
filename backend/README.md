# Foodix backend

Start the Spring Boot API from this directory with JDK 17+ and Maven 3.9.

```sh
mvn spring-boot:run "-Dspring-boot.run.arguments=--server.address=127.0.0.1"
```

Open `http://127.0.0.1:8080/api/v1/health`. A running application returns HTTP 200 and `{"status":"UP"}`. PostgreSQL, migrations, menu access, order persistence and kitchen operations are pending.
