"use client";

import mqtt from "mqtt";
import { useState, useEffect } from "react";
import styles from "./chat.module.css";

function randomName() {
  const firstNames = [
    "Lucas",
    "Ana",
    "Pedro",
    "Mariana",
    "João",
    "Beatriz",
    "Gabriel",
    "Camila",
    "Rafael",
    "Larissa",
    "Felipe",
    "Juliana",
    "Bruno",
    "Carolina",
    "Gustavo",
    "Fernanda",
    "Daniel",
    "Amanda",
    "Rodrigo",
    "Patrícia",
  ];
  const lastNames = [
    "Silva",
    "Souza",
    "Oliveira",
    "Santos",
    "Rodrigues",
    "Ferreira",
    "Almeida",
    "Costa",
    "Gomes",
    "Martins",
    "Barbosa",
    "Ribeiro",
    "Carvalho",
    "Lima",
    "Araujo",
    "Melo",
    "Pereira",
    "Nascimento",
    "Cruz",
    "Moreira",
  ];
  const first = firstNames[Math.floor(Math.random() * firstNames.length)];
  const last = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${first} ${last}`;
}

function createConnection(endpoint: string, authorizer: string) {
  return mqtt.connect(
    `wss://${endpoint}/mqtt?x-amz-customauthorizer-name=${authorizer}`,
    {
      protocolVersion: 5,
      manualConnect: true,
      username: "", // Must be empty for the authorizer
      password: "PLACEHOLDER_TOKEN", // Passed as the token to the authorizer
      clientId: randomName(),
    }
  );
}

export default function Chat({
  topic,
  endpoint,
  authorizer,
}: {
  topic: string;
  endpoint: string;
  authorizer: string;
}) {
  const [messages, setMessages] = useState<string[]>([]);
  const [connection, setConnection] = useState<mqtt.MqttClient | null>(null);

  useEffect(() => {
    const connection = createConnection(endpoint, authorizer);

    connection.on("connect", async () => {
      try {
        await connection.subscribeAsync(topic, { qos: 1 });
        setConnection(connection);
          // Mensagem automática ao entrar
          connection.publish(
            topic,
            JSON.stringify({ sender: connection.options.clientId, message: "entrou no chat" }),
            { qos: 1 }
          );
      } catch (e) {}
    });
    connection.on("message", (_fullTopic, payload) => {
      const message = new TextDecoder("utf8").decode(new Uint8Array(payload));
      setMessages((prev) => [...prev, message]);
    });
    connection.on("error", console.error);

    connection.connect();

    return () => {
      if (connection.connected) {
        // Mensagem automática ao sair
        connection.publish(
          topic,
          JSON.stringify({ sender: connection.options.clientId, message: "saiu do chat" }),
          { qos: 1 }
        );
      }
      connection.end();
      setConnection(null);
    };
  }, [topic, endpoint, authorizer]);

  return (
    <div className={styles.chat}>
      <div>
        <div className={styles.clientId}>{connection?.options.clientId!}</div>
        {connection && messages.length > 0 && (
          <div className={styles.messages}>
              {messages.map((msg, i) => {
                const parsed = JSON.parse(msg);
                const isMe = parsed.sender === connection?.options.clientId;
                // Oculta mensagem de entrada para o próprio usuário
                if (isMe && parsed.message === "entrou no chat") return null;
                return (
                  <div
                    key={i}
                    className={isMe ? styles["message-right"] : styles["message-left"]}
                  >
                    {parsed.sender}: {parsed.message}
                  </div>
                );
              })}
          </div>
        )}
      </div>
      <form
        className={styles.form}
        onSubmit={async (e) => {
          e.preventDefault();

          const input = (e.target as HTMLFormElement).message;

          connection!.publish(topic, JSON.stringify({ sender: connection?.options.clientId, message: input.value }), {
            qos: 1,
          });
          input.value = "";
        }}
      >
        <input
          required
          autoFocus
          type="text"
          name="message"
          placeholder={connection ? "Ready! Say hello..." : "Connecting..."}
        />
        <button type="submit" disabled={connection === null}>
          Send
        </button>
      </form>
    </div>
  );
}
