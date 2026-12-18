import "reflect-metadata"
import { NestFactory } from "@nestjs/core"
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger"
import { AppModule } from "./app.module"

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  // Enable CORS for frontend clients (apps/web, mobile apps, POS terminals)
  app.enableCors({
    origin: "*",
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
    credentials: true,
  })

  // OpenAPI / Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle("Grand Hotel & Resort — Front Office Management API")
    .setDescription(
      "Enterprise Front Office Department backend API suite covering Reservations, Registrations (e-GRC), Room Rack, Key Control, Bell Desk, Cashiering, Folios, Night Audit, and Interdepartmental Operations."
    )
    .setVersion("1.0.0")
    .addTag("Front Office - KPIs")
    .addTag("Front Office - Rooms & Tape Chart")
    .addTag("Front Office - Reservations")
    .addTag("Front Office - Check-In & Check-Out")
    .addTag("Front Office - Key Control")
    .addTag("Front Office - Bell Desk & Left Luggage")
    .addTag("Front Office - Wake-Up Calls")
    .addTag("Front Office - Cashiering & Folios")
    .addTag("Front Office - Interdepartmental")
    .addTag("Front Office - Night Audit")
    .build()

  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup("api/docs", app, document)

  const port = process.env.PORT || 4000
  await app.listen(port)
  console.log(`🚀 Grand Hotel Front Office API running on: http://localhost:${port}`)
  console.log(`📚 Swagger API Documentation available at: http://localhost:${port}/api/docs`)
}

bootstrap()
