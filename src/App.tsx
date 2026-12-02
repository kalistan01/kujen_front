import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/ThemeProvider";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import AssignmentDetails from "./pages/assignment/AssignmentDetails";
import { Dashboard } from "./components/Dashboard";
import { AssignmentManagement } from "./pages/assignment/AssignmentManagement";
import { LorryOwnerManagement } from "./pages/lorry/LorryOwnerManagement";
import { RoleManagement } from "./pages/role/RoleManagement";
import { UserManagement } from "./pages/user/UserManagement";
import PrivateRoute from "./PrivateRoute";
import { SettingsPage } from "./pages/settings/Settings";
import { OutHireManagement } from "./pages/outhire/OutHireManagement";
import { BuyerManagement } from "./pages/buyer/BuyerManagement";
import { ShippingLineManagement } from "./pages/shipping-line/ShippingLineManagement";
import { StaffMemberManagement } from "./pages/staff-member/StaffMemberManagement";
import { AttendanceManagement } from "./pages/attendance/AttendanceManagement";
import { LogsPage } from "./pages/logs/LogsPage";
import { ReportsPage } from "./pages/reports/ReportsPage";
import { NotePage } from "./pages/note/NotePage";
import { OtPaidPage } from "./pages/ot-paid/OtPaidPage";
import RequirePermission from "./components/RequirePermission";
import { P } from "./lib/permissions";

const queryClient = new QueryClient();
const token: string | null = localStorage.getItem("token");
const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="light" storageKey="logistics-ui-theme">
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
              <Route path="/" element={<PrivateRoute />}>
                <Route path="/" element={<Dashboard />} />
                <Route
                  path="/assignments"
                  element={
                    <RequirePermission ids={[P.ASSIGNMENTS_VIEW, P.ASSIGNMENTS_ADD, P.ASSIGNMENTS_EDIT]}>
                      <AssignmentManagement />
                    </RequirePermission>
                  }
                >
                  <Route index element={null} />
                  <Route path="containers" element={null} />
                  <Route path="fcl-extended" element={null} />
                  <Route path="documents" element={null} />
                </Route>
                <Route
                  path="/settings"
                  element={
                    <RequirePermission ids={[P.DESTINATIONS_VIEW, P.DESTINATIONS_ADD, P.DESTINATIONS_EDIT]}>
                      <SettingsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/out-hires"
                  element={
                    <RequirePermission ids={[P.DESTINATIONS_VIEW, P.DESTINATIONS_ADD, P.DESTINATIONS_EDIT]}>
                      <OutHireManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/shipping-lines"
                  element={
                    <RequirePermission ids={[P.ASSIGNMENTS_VIEW, P.ASSIGNMENTS_ADD, P.ASSIGNMENTS_EDIT]}>
                      <ShippingLineManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/buyers"
                  element={
                    <RequirePermission ids={[P.BUYERS_VIEW, P.BUYERS_ADD, P.BUYERS_EDIT]}>
                      <BuyerManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/staff-members"
                  element={
                    <RequirePermission
                      ids={[
                        P.STAFF_MEMBERS_VIEW,
                        P.STAFF_MEMBERS_ADD,
                        P.STAFF_MEMBERS_EDIT,
                      ]}
                    >
                      <StaffMemberManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/attendance"
                  element={
                    <RequirePermission ids={[P.ATTENDANCE_VIEW, P.ATTENDANCE_MARK]}>
                      <AttendanceManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/destinations"
                  element={
                    <RequirePermission ids={[P.DESTINATIONS_VIEW, P.DESTINATIONS_ADD, P.DESTINATIONS_EDIT]}>
                      <Navigate to="/settings" replace />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RequirePermission ids={[P.USERS_VIEW, P.USERS_ADD, P.USERS_EDIT]}>
                      <UserManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/roles"
                  element={
                    <RequirePermission ids={[P.ROLES_VIEW, P.ROLES_ADD, P.ROLES_EDIT]}>
                      <RoleManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/logs"
                  element={
                    <RequirePermission ids={[P.LOGS_VIEW]}>
                      <LogsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/lorry-owners"
                  element={
                    <RequirePermission ids={[P.LORRIES_VIEW, P.LORRIES_ADD, P.LORRIES_EDIT]}>
                      <LorryOwnerManagement />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <RequirePermission
                      ids={[
                        P.ASSIGNMENTS_VIEW,
                        P.ASSIGNMENTS_ADD,
                        P.ASSIGNMENTS_EDIT,
                        P.LORRIES_VIEW,
                        P.LORRIES_ADD,
                        P.LORRIES_EDIT,
                      ]}
                    >
                      <ReportsPage />
                    </RequirePermission>
                  }
                >
                  <Route index element={null} />
                  <Route path="lorries" element={null} />
                  <Route path="lorry-owners" element={null} />
                </Route>
                <Route path="/note" element={<NotePage />} />
                <Route
                  path="/assignment/:id"
                  element={
                    <RequirePermission ids={[P.ASSIGNMENTS_VIEW, P.ASSIGNMENTS_ADD, P.ASSIGNMENTS_EDIT]}>
                      <AssignmentDetails />
                    </RequirePermission>
                  }
                />
                <Route
                  path="/ot-paid"
                  element={
                    <RequirePermission
                      ids={[
                        P.OT_RECEIPTS_VIEW,
                        P.OT_RECEIPTS_ADD,
                        P.OT_RECEIPTS_EDIT,
                      ]}
                    >
                      <OtPaidPage />
                    </RequirePermission>
                  }
                >
                  <Route index element={null} />
                  <Route path="paid" element={null} />
                </Route>
              </Route>
           <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
