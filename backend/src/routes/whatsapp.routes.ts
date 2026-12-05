import { Hono } from "hono";
import {
  receiveWhatsAppWebhookHandler,
  verifyWhatsAppWebhookHandler,
} from "../controllers/whatsapp.controller.js";

export const whatsappRoutes = new Hono();

whatsappRoutes.get("/webhook", verifyWhatsAppWebhookHandler);
whatsappRoutes.post("/webhook", receiveWhatsAppWebhookHandler);
