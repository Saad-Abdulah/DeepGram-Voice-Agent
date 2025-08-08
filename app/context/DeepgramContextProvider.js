"use client";

import { createContext, useContext, useState, useRef } from "react";
import { getAuthToken, sendKeepAliveMessage } from "app/utils/deepgramUtils";

const DeepgramContext = createContext();

const DeepgramContextProvider = ({ children }) => {
  const [socket, setSocket] = useState();
  const [socketState, setSocketState] = useState(-1);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [rateLimited, setRateLimited] = useState(false);
  const keepAlive = useRef();
  const maxReconnectAttempts = 5;

  const connectToDeepgram = async () => {
    if (reconnectAttempts >= maxReconnectAttempts) {
      console.log("Max reconnect attempts reached.");
      // we don't actually know this is a rate limit, but want to show this anyways
      setRateLimited(true);
      return;
    }

    setSocketState(0); // connecting

    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        console.error("Failed to get authentication token");
        setSocketState(2); // error
        return;
      }

      const newSocket = new WebSocket("wss://agent.deepgram.com/v1/agent/converse", [
        "bearer",
        authToken,
      ]);

      const onOpen = () => {
        setSocketState(1); // connected
        setReconnectAttempts(0); // reset reconnect attempts after a successful connection
        console.log("WebSocket connected.");
        keepAlive.current = setInterval(sendKeepAliveMessage(newSocket), 10000);
      };

      const onError = (err) => {
        setSocketState(2); // error
        console.error("WebSocket error:", err);
      };

      const onClose = (event) => {
        clearInterval(keepAlive.current);
        setSocketState(3); // closed
        console.info("WebSocket closed. Code:", event.code, "Reason:", event.reason);
        
        // Don't reconnect if it was a normal closure or authentication error
        if (event.code === 1000 || event.code === 1008) {
          console.log("WebSocket closed normally or due to policy violation");
          return;
        }
        
        console.info("Attempting to reconnect...");
        setTimeout(connectToDeepgram, 3000); // reconnect after 3 seconds
        setReconnectAttempts((attempts) => attempts + 1);
      };

          const onMessage = () => {
        // console.info("message", e);
      };

      newSocket.binaryType = "arraybuffer";
      newSocket.addEventListener("open", onOpen);
      newSocket.addEventListener("error", onError);
      newSocket.addEventListener("close", onClose);
      newSocket.addEventListener("message", onMessage);

      setSocket(newSocket);
    } catch (error) {
      console.error("Failed to connect to Deepgram:", error);
      setSocketState(2); // error
      setReconnectAttempts((attempts) => attempts + 1);
    }
  };

  return (
    <DeepgramContext.Provider
      value={{
        socket,
        socketState,
        rateLimited,
        connectToDeepgram,
      }}
    >
      {children}
    </DeepgramContext.Provider>
  );
};

function useDeepgram() {
  return useContext(DeepgramContext);
}

export { DeepgramContextProvider, useDeepgram };
