import { Route, Switch } from "wouter";
import { AuthProvider } from "./hooks/use-auth";
import { ProtectedRoute } from "./components/protected-route";

// Pages
import LandingPage from "./pages/landing-page";
import AuthPage from "./pages/auth-page";
import AdminDashboard from "./pages/dashboards/admin-dashboard";
import FarmerDashboard from "./pages/dashboards/farmer-dashboard";
import BuyerDashboard from "./pages/dashboards/buyer-dashboard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />

      {/* Role-Protected Routes */}
      <Route path="/admin">
        <ProtectedRoute allowedRoles={["admin"]} component={AdminDashboard} />
      </Route>
      <Route path="/farmer">
        <ProtectedRoute allowedRoles={["farmer"]} component={FarmerDashboard} />
      </Route>
      <Route path="/buyer">
        <ProtectedRoute allowedRoles={["buyer"]} component={BuyerDashboard} />
      </Route>
      
      <Route>404 Page Not Found</Route>
    </Switch>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

export default App;
