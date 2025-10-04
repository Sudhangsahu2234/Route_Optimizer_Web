'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Route, RouteCalculationRequest, Coordinates, User } from '@/types';
import apiService from '@/services/api';
import Map from '@/components/Map';
import RouteForm from '@/components/RouteForm';
import RouteList from '@/components/RouteList';
import LoginForm from '@/components/LoginForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, MapPin, Navigation, User as UserIcon, LogOut } from 'lucide-react';

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showTraffic, setShowTraffic] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await apiService.getCurrentUser();
      if (response.success && response.data) {
        setUser(response.data);
      }
    } catch (error) {
      console.log('User not authenticated');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await apiService.login(email, password);
      if (response.success && response.data) {
        setUser(response.data.user);
        await loadRoutes();
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
      setUser(null);
      setRoutes([]);
      setSelectedRoute(null);
    } catch (error: any) {
      setError(error.message);
    }
  };

  const loadRoutes = async () => {
    try {
      const response = await apiService.getRoutes();
      if (response.success && response.data) {
        setRoutes(response.data || []);
      }
    } catch (error: any) {
      setError(error.message);
    }
  };

  const handleRouteCalculate = async (routeData: RouteCalculationRequest) => {
    try {
      setIsCalculating(true);
      setError(null);

      const response = await apiService.calculateRoute(routeData);
      if (response.success && response.data) {
        setSelectedRoute(response.data.route);
        await loadRoutes(); // Refresh routes list
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleRouteSelect = (route: Route) => {
    setSelectedRoute(route);
  };

  const handleRouteDelete = async (routeId: string) => {
    try {
      await apiService.deleteRoute(routeId);
      await loadRoutes();
      if (selectedRoute?._id === routeId) {
        setSelectedRoute(null);
      }
    } catch (error: any) {
      setError(error.message);
    }
  };

  const toggleTraffic = () => {
    setShowTraffic(!showTraffic);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading Route Optimizer...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Navigation className="h-6 w-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl">Route Optimizer</CardTitle>
            <CardDescription>
              Sign in to start optimizing your routes with real-time traffic data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm onLogin={handleLogin} />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Navigation className="h-8 w-8 text-blue-600" />
                <h1 className="text-xl font-bold text-gray-900">Route Optimizer</h1>
              </div>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Real-time Traffic
              </Badge>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <UserIcon className="h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">{user.name}</span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => setError(null)}
            >
              Dismiss
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel - Route Form and List */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="h-5 w-5" />
                  <span>Plan Route</span>
                </CardTitle>
                <CardDescription>
                  Enter your origin and destination to calculate the optimal route
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RouteForm
                  onSubmit={handleRouteCalculate}
                  isLoading={isCalculating}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your Routes</CardTitle>
                <CardDescription>
                  View and manage your saved routes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RouteList
                  routes={routes}
                  onRouteSelect={handleRouteSelect}
                  onRouteDelete={handleRouteDelete}
                  isLoading={false}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Map */}
          <div className="lg:col-span-2">
            <Card className="h-[600px]">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Map View</CardTitle>
                    <CardDescription>
                      {selectedRoute
                        ? `${selectedRoute.name} - ${selectedRoute.distance.text}`
                        : 'Select a route or plan a new one'
                      }
                    </CardDescription>
                  </div>
                  <Button
                    variant={showTraffic ? "default" : "outline"}
                    size="sm"
                    onClick={toggleTraffic}
                  >
                    {showTraffic ? 'Hide' : 'Show'} Traffic
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0 h-full">
                <Map
                  routes={selectedRoute ? [selectedRoute] : routes}
                  apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''}
                  onRouteSelect={handleRouteSelect}
                  selectedRoute={selectedRoute}
                  showTraffic={showTraffic}
                  height="100%"
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
