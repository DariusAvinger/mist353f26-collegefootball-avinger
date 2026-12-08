import { Navigate, Route, Routes } from "react-router-dom";
import { RequireAdmin, RequireAuth } from "./components/Guards.jsx";
import Layout from "./components/Layout.jsx";
import Admin from "./pages/Admin.jsx";
import BrowseTeams from "./pages/BrowseTeams.jsx";
import MyTeams from "./pages/MyTeams.jsx";
import Register from "./pages/Register.jsx";
import SignIn from "./pages/SignIn.jsx";
import TeamResults from "./pages/TeamResults.jsx";
import TeamSchedule from "./pages/TeamSchedule.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<MyTeams />} />
        <Route path="teams" element={<BrowseTeams />} />
        <Route path="teams/:teamId/schedule" element={<TeamSchedule />} />
        <Route path="teams/:teamId/results" element={<TeamResults />} />
        <Route
          path="admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
