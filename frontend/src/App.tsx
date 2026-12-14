import { createTheme, MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";
import { HelmetProvider } from "react-helmet-async";
import {
  createBrowserRouter,
  RouteObject,
  RouterProvider,
} from "react-router-dom";
import LargeCard from "./components/LargeCard";
import Layout from "./components/Layout";
import SmallCard from "./components/SmallCard";
import PrivacyPolicy from "./documents/privacy-policy.md?raw";
import TermsOfService from "./documents/terms-of-service.md?raw";
import Document from "./pages/Document";
import Error404 from "./pages/Error/404";
import Home from "./pages/Home";

const layoutTheme = createTheme({
  fontFamily: "Be Vietnam Pro, sans-serif",
  breakpoints: {
    smallHeader: "600px",
  },
});

const routes: RouteObject[] = [
  {
    path: "/",
    element: (
      <MantineProvider theme={layoutTheme}>
        <Notifications />
        <Layout />
      </MantineProvider>
    ),
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/privacy-policy",
        element: (
          <Document
            text={PrivacyPolicy}
            id="privacy-policy"
            title="Privacy Policy"
          />
        ),
      },
      {
        path: "/terms-of-service",
        element: (
          <Document
            text={TermsOfService}
            id="terms-of-service"
            title="Terms of Service"
          />
        ),
      },
      {
        path: "/*",
        element: <Error404 />,
      },
    ],
  },
  {
    path: "/smallcard",
    element: <SmallCard />,
  },
  {
    path: "/largecard",
    element: <LargeCard />,
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return (
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  );
}
