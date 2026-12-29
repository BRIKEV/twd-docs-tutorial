import { createBrowserRouter } from "react-router";
import Layout from "./components/Layout";
import LoadError from "./components/LoadError";
import Helloworld from "./pages/Helloworld/Helloworld";
import TodoList from "./pages/TodoList/TodoList";
import QRScanner from "./pages/QRScanner/QRScanner";
import Landing from "./pages/Landing/Landing"; // SPIKE
import Planner from "./pages/Planner/Planner";
import { loadPlans } from "./pages/Planner/loader";
import { planActions } from "./pages/Planner/action";
import { loadTodos } from "./pages/TodoList/loader";
import { todoActions } from "./pages/TodoList/action";

const AppRoutes = createBrowserRouter([
  {
    Component: Layout,
    HydrateFallback: () => null,
    children: [
      {
        path: "/",
        Component: Helloworld,
      },
      {
        path: "/todos",
        loader: loadTodos,
        action: todoActions,
        Component: TodoList,
        ErrorBoundary: LoadError,
      },
      {
        path: "/planner",
        loader: loadPlans,
        action: planActions,
        Component: Planner,
        ErrorBoundary: LoadError,
      },
      {
        path: "/qr-scanner",
        Component: QRScanner,
      },
    ],
  },
  {
    path: "/landing-a",
    element: <Landing variant="a" />,
  },
  {
    path: "/landing-b",
    element: <Landing variant="b" />,
  },
  {
    path: "/landing-c",
    element: <Landing variant="c" />,
  },
  {
    path: "/testin-library",
    element: <div>Testin Library</div>,
  },
  {
    path: "*",
    element: <div>Not Found</div>,
  },
]);

export default AppRoutes;
