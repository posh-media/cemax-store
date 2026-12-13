import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminShell } from '@/admin/AdminShell'
import { RequireAdmin } from '@/admin/RequireAdmin'
import { Layout } from '@/components/layout/Layout'
import { PageLoader } from '@/components/ui/States'

const HomePage = lazy(() => import('@/pages/HomePage'))
const ShopPage = lazy(() => import('@/pages/ShopPage'))
const ProductPage = lazy(() => import('@/pages/ProductPage'))
const CartPage = lazy(() => import('@/pages/CartPage'))
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'))
const MockGatewayPage = lazy(() => import('@/pages/MockGatewayPage'))
const PaymentCallbackPage = lazy(() => import('@/pages/PaymentCallbackPage'))
const OrderConfirmationPage = lazy(() => import('@/pages/OrderConfirmationPage'))
const AccountPage = lazy(() => import('@/pages/AccountPage'))
const WishlistPage = lazy(() => import('@/pages/WishlistPage'))
const DealsPage = lazy(() => import('@/pages/DealsPage'))
const TrackOrderPage = lazy(() => import('@/pages/TrackOrderPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const AboutPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.AboutPage })),
)
const ContactPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.ContactPage })),
)
const HelpPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.HelpPage })),
)
const ShippingPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.ShippingPage })),
)
const PrivacyPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.PrivacyPage })),
)
const TermsPage = lazy(() =>
  import('@/pages/StaticPages').then((module) => ({ default: module.TermsPage })),
)

const AdminLoginPage = lazy(() => import('@/admin/AdminLoginPage'))
const AdminDashboardPage = lazy(() => import('@/admin/pages/DashboardPage'))
const AdminProductsPage = lazy(() => import('@/admin/pages/ProductsPage'))
const AdminCategoriesPage = lazy(() => import('@/admin/pages/CategoriesPage'))
const AdminBrandsPage = lazy(() => import('@/admin/pages/BrandsPage'))
const AdminOrdersPage = lazy(() => import('@/admin/pages/OrdersPage'))
const AdminCustomersPage = lazy(() => import('@/admin/pages/CustomersPage'))
const AdminCouponsPage = lazy(() => import('@/admin/pages/CouponsPage'))
const AdminBannersPage = lazy(() => import('@/admin/pages/BannersPage'))
const AdminSettingsPage = lazy(() => import('@/admin/pages/SettingsPage'))

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Storefront */}
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="category/:slug" element={<ShopPage />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order-confirmation/:reference" element={<OrderConfirmationPage />} />
            <Route path="track-order" element={<TrackOrderPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route path="deals" element={<DealsPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="help" element={<HelpPage />} />
            <Route path="shipping" element={<ShippingPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Payment gateway + callback render without storefront chrome */}
          <Route path="pay/mock/:reference" element={<MockGatewayPage />} />
          <Route path="payment/callback" element={<PaymentCallbackPage />} />

          {/* Admin */}
          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<RequireAdmin />}>
            <Route element={<AdminShell />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="brands" element={<AdminBrandsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="banners" element={<AdminBannersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
