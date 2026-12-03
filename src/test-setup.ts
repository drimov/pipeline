import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

// jsdom does not implement scrolling; TanStack Router resets the scroll on every navigation.
window.scrollTo = () => {};

afterEach(cleanup);
