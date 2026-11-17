import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import ContentManagementPage from './pages/content/ContentManagementPage';
import DailyQuestionListPage from './pages/dailyQuestions/DailyQuestionListPage';
import DailyQuestionAddPage from './pages/dailyQuestions/DailyQuestionAddPage';
import DailyQuestionEditPage from './pages/dailyQuestions/DailyQuestionEditPage';
import DiscountCodeListPage from './pages/discountCodes/DiscountCodeListPage';
import DiscountCodeAddPage from './pages/discountCodes/DiscountCodeAddPage';
import DiscountCodeEditPage from './pages/discountCodes/DiscountCodeEditPage';
import PublisherListPage from './pages/publishers/PublisherListPage';
import PublisherAddPage from './pages/publishers/PublisherAddPage';
import PublisherEditPage from './pages/publishers/PublisherEditPage';
import BookAccessCodesPage from './pages/books/BookAccessCodesPage';
import AccessCodeManagementPage from './pages/accessCodes/AccessCodeManagementPage';
import PurchaseListPage from './pages/purchases/PurchaseListPage';
import PurchaseDetailPage from './pages/purchases/PurchaseDetailPage';
import UserListPage from './pages/users/UserListPage';
import UserAddPage from './pages/users/UserAddPage';
import ProfilePage from './pages/profile/ProfilePage';
import { ToastHost } from './components/common/Toast';

const queryClient = new QueryClient();

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <ToastHost />
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />

                    <Route element={<ProtectedRoute />}>
                        <Route path="/" element={<MainLayout />}>
                            <Route index element={<Dashboard />} />
                            <Route path="content-management" element={<ContentManagementPage />} />

                            <Route path="daily-questions" element={<DailyQuestionListPage />} />
                            <Route path="daily-questions/add" element={<DailyQuestionAddPage />} />
                            <Route path="daily-questions/edit/:id" element={<DailyQuestionEditPage />} />

                            <Route path="discounts" element={<DiscountCodeListPage />} />
                            <Route path="discounts/add" element={<DiscountCodeAddPage />} />
                            <Route path="discounts/edit/:id" element={<DiscountCodeEditPage />} />

                            <Route path="publishers" element={<PublisherListPage />} />
                            <Route path="publishers/add" element={<PublisherAddPage />} />
                            <Route path="publishers/edit/:id" element={<PublisherEditPage />} />

                            <Route path="books/:bookId/access-codes" element={<BookAccessCodesPage />} />
                            <Route path="access-codes" element={<AccessCodeManagementPage />} />

                            <Route path="purchases" element={<PurchaseListPage />} />
                            <Route path="purchases/:id" element={<PurchaseDetailPage />} />

                            <Route
                                path="users"
                                element={
                                    <ProtectedRoute requireSuperAdmin>
                                        <UserListPage />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="users/add"
                                element={
                                    <ProtectedRoute requireSuperAdmin>
                                        <UserAddPage />
                                    </ProtectedRoute>
                                }
                            />

                            <Route path="profile" element={<ProfilePage />} />
                        </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </QueryClientProvider>
    );
}

export default App;
