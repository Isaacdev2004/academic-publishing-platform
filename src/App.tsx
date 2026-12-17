import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ContentProvider } from './context/ContentContext';
import { CartProvider } from './context/CartContext';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import AdminRoute from './components/AdminRoute';
import AdminLayout from './components/AdminLayout';
import HomePage from './pages/HomePage';
import JournalsPage from './pages/JournalsPage';
import JournalDetailPage from './pages/JournalDetailPage';
import DisciplineJournalsPage from './pages/DisciplineJournalsPage';
import TypeJournalsPage from './pages/TypeJournalsPage';
import AccessJournalsPage from './pages/AccessJournalsPage';
import BooksPage from './pages/BooksPage';
import BookDetailPage from './pages/BookDetailPage';
import TrainingPage from './pages/TrainingPage';
import AboutPage from './pages/AboutPage';
import SubmissionsPage from './pages/SubmissionsPage';
import NewsPage from './pages/NewsPage';
import ContactPage from './pages/ContactPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import CheckoutPage from './pages/CheckoutPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminAccountsPage from './pages/admin/AdminAccountsPage';
import AdminJournalsPage from './pages/admin/AdminJournalsPage';
import AdminBooksPage from './pages/admin/AdminBooksPage';
import AdminNewsPage from './pages/admin/AdminNewsPage';
import AdminSubmissionsPage from './pages/admin/AdminSubmissionsPage';
import AdminTrainingPage from './pages/admin/AdminTrainingPage';
import AdminTeamPage from './pages/admin/AdminTeamPage';
import AdminContactsPage from './pages/admin/AdminContactsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminPaymentReceiptsPage from './pages/admin/AdminPaymentReceiptsPage';
import AdminJournalArticlesPage from './pages/admin/AdminJournalArticlesPage';
import ArticleReaderPage from './pages/ArticleReaderPage';

function AppShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6]">
      {!isAdminRoute && <Header />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/journals" element={<JournalsPage />} />
          <Route path="/journals/discipline/:slug" element={<DisciplineJournalsPage />} />
          <Route path="/journals/type/:slug" element={<TypeJournalsPage />} />
          <Route path="/journals/access/:slug" element={<AccessJournalsPage />} />
          <Route path="/journals/:id" element={<JournalDetailPage />} />
          <Route path="/articles/:articleId/read" element={<ArticleReaderPage />} />
          <Route path="/books" element={<BooksPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/submissions" element={<SubmissionsPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="accounts" element={<AdminAccountsPage />} />
            <Route path="journals" element={<AdminJournalsPage />} />
            <Route path="journals/:journalId/articles" element={<AdminJournalArticlesPage />} />
            <Route path="books" element={<AdminBooksPage />} />
            <Route path="news" element={<AdminNewsPage />} />
            <Route path="submissions" element={<AdminSubmissionsPage />} />
            <Route path="training" element={<AdminTrainingPage />} />
            <Route path="team" element={<AdminTeamPage />} />
            <Route path="contacts" element={<AdminContactsPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="payments" element={<AdminPaymentReceiptsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <ContentProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
        </ContentProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
