import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ApiResponse, Route, User, TrafficSummary, RouteCalculationRequest, RouteCalculationResponse } from '@/types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle common errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearToken();
          // Redirect to login if on client side
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Token management
  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  private setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('token', token);
  }

  private clearToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('token');
  }

  // Authentication methods
  async login(email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    try {
      const response: AxiosResponse<ApiResponse<{ user: User; token: string }>> = await this.api.post('/auth/login', {
        email,
        password,
      });

      if (response.data.success && response.data.data) {
        this.setToken(response.data.data.token);
      }

      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Login failed');
    }
  }

  async register(name: string, email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    try {
      const response: AxiosResponse<ApiResponse<{ user: User; token: string }>> = await this.api.post('/auth/register', {
        name,
        email,
        password,
      });

      if (response.data.success && response.data.data) {
        this.setToken(response.data.data.token);
      }

      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Registration failed');
    }
  }

  async logout(): Promise<ApiResponse<any>> {
    try {
      const response: AxiosResponse<ApiResponse<any>> = await this.api.post('/auth/logout');
      this.clearToken();
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Logout failed');
    }
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    try {
      const response: AxiosResponse<ApiResponse<User>> = await this.api.get('/auth/me');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get user data');
    }
  }

  // Route methods
  async calculateRoute(routeData: RouteCalculationRequest): Promise<ApiResponse<RouteCalculationResponse>> {
    try {
      const response: AxiosResponse<ApiResponse<RouteCalculationResponse>> = await this.api.post('/routes/calculate', routeData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to calculate route');
    }
  }

  async getRoutes(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    transportMode?: string;
    showPublic?: boolean;
    search?: string;
  }): Promise<ApiResponse<Route[]>> {
    try {
      const response: AxiosResponse<ApiResponse<Route[]>> = await this.api.get('/routes', { params });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get routes');
    }
  }

  async getRoute(routeId: string): Promise<ApiResponse<Route & { trafficSummary?: TrafficSummary }>> {
    try {
      const response: AxiosResponse<ApiResponse<Route & { trafficSummary?: TrafficSummary }>> = await this.api.get(`/routes/${routeId}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get route');
    }
  }

  async updateRoute(routeId: string, updates: Partial<Route>): Promise<ApiResponse<Route>> {
    try {
      const response: AxiosResponse<ApiResponse<Route>> = await this.api.put(`/routes/${routeId}`, updates);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update route');
    }
  }

  async deleteRoute(routeId: string): Promise<ApiResponse<any>> {
    try {
      const response: AxiosResponse<ApiResponse<any>> = await this.api.delete(`/routes/${routeId}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete route');
    }
  }

  async getPopularRoutes(limit?: number): Promise<ApiResponse<Route[]>> {
    try {
      const params = limit ? { limit } : {};
      const response: AxiosResponse<ApiResponse<Route[]>> = await this.api.get('/routes/public/popular', { params });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get popular routes');
    }
  }

  // Traffic methods
  async getTrafficData(routeId: string): Promise<ApiResponse<{
    routeId: string;
    trafficSummary: TrafficSummary;
    recentTraffic: any[];
    lastUpdated: Date;
  }>> {
    try {
      const response: AxiosResponse<ApiResponse<{
        routeId: string;
        trafficSummary: TrafficSummary;
        recentTraffic: any[];
        lastUpdated: Date;
      }>> = await this.api.get(`/traffic/${routeId}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get traffic data');
    }
  }

  async updateTrafficData(routeId: string): Promise<ApiResponse<{
    routeId: string;
    trafficEntries: number;
    lastUpdated: Date;
  }>> {
    try {
      const response: AxiosResponse<ApiResponse<{
        routeId: string;
        trafficEntries: number;
        lastUpdated: Date;
      }>> = await this.api.post(`/traffic/${routeId}/update`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update traffic data');
    }
  }

  async getTrafficSummary(): Promise<ApiResponse<Array<{
    routeId: string;
    routeName: string;
    overallCondition: string;
    averageDelay: number;
    averageCongestion: number;
    lastUpdated: Date | null;
    dataPoints: number;
  }>>> {
    try {
      const response: AxiosResponse<ApiResponse<Array<{
        routeId: string;
        routeName: string;
        overallCondition: string;
        averageDelay: number;
        averageCongestion: number;
        lastUpdated: Date | null;
        dataPoints: number;
      }>>> = await this.api.get('/traffic/summary/all');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get traffic summary');
    }
  }

  // Health check
  async healthCheck(): Promise<ApiResponse<{ status: string; message: string; timestamp: string }>> {
    try {
      const response: AxiosResponse<ApiResponse<{ status: string; message: string; timestamp: string }>> = await this.api.get('/health');
      return response.data;
    } catch (error: any) {
      throw new Error('API is not available');
    }
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;