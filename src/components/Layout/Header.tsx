import React, { useEffect, useState } from 'react'; 
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { fetchContactSettings } from '../../services/settingsService';
import { 
  Menu, X, ChevronDown, User, LogOut, ShoppingCart, 
  LayoutDashboard, Search, Shield
} from 'lucide-react';
import logo from '../../assets/pragmasam-global-logo.png';

const Header: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [publishingOpen, setPublishingOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchContactSettings()
      .then((settings) => setLogoUrl(settings.logoUrl ?? null))
      .catch(() => setLogoUrl(null));
  }, [location.pathname]);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="bg-[#1A3A5C] text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-20">
           {/* Logo */}
          
          {/* Logo */}
{/* Logo */}
<Link to="/" className="flex items-center">
  <img
    src={logoUrl || logo}
    alt="Pragmasam Publishing Logo"
    className="h-16 w-auto object-contain"
  />
</Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-4 py-2 rounded transition-colors ${
                isActive('/') ? 'bg-white/10' : 'hover:bg-white/10'
              }`}
            >
              Home
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setPublishingOpen(true)}
              onMouseLeave={() => setPublishingOpen(false)}
            >
              <button
                className={`flex items-center px-4 py-2 rounded transition-colors ${
                  location.pathname.startsWith('/journals') || location.pathname.startsWith('/books')
                    ? 'bg-white/10'
                    : 'hover:bg-white/10'
                }`}
              >
                Publishing <ChevronDown className="ml-1 w-4 h-4" />
              </button>
              {publishingOpen && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white text-[#2E2E2E] rounded-lg shadow-xl border border-gray-100 py-2">
                  <Link to="/journals" className="block px-4 py-2 hover:bg-[#F9F8F6]">Journals</Link>
                  <Link to="/books" className="block px-4 py-2 hover:bg-[#F9F8F6]">Books</Link>
                </div>
              )}
            </div>

            <div
              className="relative"
              onMouseEnter={() => setMediaOpen(true)}
              onMouseLeave={() => setMediaOpen(false)}
            >
              <button
                className={`flex items-center px-4 py-2 rounded transition-colors ${
                  location.pathname.startsWith('/news') || location.pathname.startsWith('/training')
                    ? 'bg-white/10'
                    : 'hover:bg-white/10'
                }`}
              >
                Media <ChevronDown className="ml-1 w-4 h-4" />
              </button>
              {mediaOpen && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white text-[#2E2E2E] rounded-lg shadow-xl border border-gray-100 py-2">
                  <Link to="/news" className="block px-4 py-2 hover:bg-[#F9F8F6]">News</Link>
                  <Link to="/training" className="block px-4 py-2 hover:bg-[#F9F8F6]">Training</Link>
                </div>
              )}
            </div>

            <Link to="/submissions" className={`px-4 py-2 rounded transition-colors ${isActive('/submissions') ? 'bg-white/10' : 'hover:bg-white/10'}`}>
              Submissions
            </Link>
            <Link to="/about" className={`px-4 py-2 rounded transition-colors ${isActive('/about') ? 'bg-white/10' : 'hover:bg-white/10'}`}>
              About
            </Link>
            <Link to="/contact" className={`px-4 py-2 rounded transition-colors ${isActive('/contact') ? 'bg-white/10' : 'hover:bg-white/10'}`}>
              Contact
            </Link>
          </nav>

          {/* Right Side Actions */}
          <div className="hidden lg:flex items-center space-x-3">
            <Link
              to="/checkout"
              className="relative p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#C8922A] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 px-3 py-2 rounded hover:bg-white/10 transition-colors"
                >
                  <User className="w-5 h-5" />
                  <span className="text-sm">{user?.name.split(' ')[0]}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white text-[#2E2E2E] rounded-lg shadow-xl border border-gray-100 py-2">
                    <Link
                      to="/dashboard"
                      className="flex items-center px-4 py-2 hover:bg-[#F9F8F6] transition-colors"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      Dashboard
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center px-4 py-2 hover:bg-[#F9F8F6] transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Shield className="w-4 h-4 mr-2" />
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="w-full text-left px-4 py-2 hover:bg-[#F9F8F6] transition-colors flex items-center"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm border border-white/30 rounded hover:bg-white/10 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm bg-[#C8922A] text-white rounded hover:bg-[#B07E25] transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 hover:bg-white/10 rounded transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#1A3A5C] border-t border-white/10">
          <div className="px-4 py-4 space-y-2">
            <Link
              to="/"
              className="block px-4 py-2 rounded hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              Home
            </Link>
            
            <p className="px-4 py-1 text-xs text-gray-400 uppercase tracking-wider">Publishing</p>
            <Link to="/journals" className="block px-4 py-2 rounded hover:bg-white/10" onClick={() => setMobileMenuOpen(false)}>Journals</Link>
            <Link to="/books" className="block px-4 py-2 rounded hover:bg-white/10" onClick={() => setMobileMenuOpen(false)}>Books</Link>
            <p className="px-4 py-1 text-xs text-gray-400 uppercase tracking-wider mt-2">Media</p>
            <Link to="/news" className="block px-4 py-2 rounded hover:bg-white/10" onClick={() => setMobileMenuOpen(false)}>News</Link>
            <Link to="/training" className="block px-4 py-2 rounded hover:bg-white/10" onClick={() => setMobileMenuOpen(false)}>Training</Link>
            <Link
              to="/about"
              className="block px-4 py-2 rounded hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              About
            </Link>
            <Link
              to="/submissions"
              className="block px-4 py-2 rounded hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              Submissions
            </Link>
            <Link
              to="/contact"
              className="block px-4 py-2 rounded hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </Link>

            <div className="border-t border-white/10 pt-4 mt-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    className="block px-4 py-2 rounded hover:bg-white/10"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="block px-4 py-2 rounded hover:bg-white/10"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                    className="w-full text-left px-4 py-2 rounded hover:bg-white/10"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="space-y-2">
                  <Link
                    to="/login"
                    className="block px-4 py-2 text-center border border-white/30 rounded hover:bg-white/10"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    className="block px-4 py-2 text-center bg-[#C8922A] text-white rounded hover:bg-[#B07E25]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
