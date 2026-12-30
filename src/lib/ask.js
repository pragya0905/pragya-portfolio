import { createContext, useContext } from "react";

// Opens the chat. Any "Ask PJ" button can use it, wherever it is on the page.
export const AskContext = createContext(() => {});
export const useAsk = () => useContext(AskContext);
