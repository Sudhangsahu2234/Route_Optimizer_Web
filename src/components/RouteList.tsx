'use client';

import React from 'react';
import { Route } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation, Clock, Trash2 } from 'lucide-react';

interface RouteListProps {
  routes: Route[];
  onRouteSelect: (route: Route) => void;
  onRouteDelete: (routeId: string) => Promise<void>;
  isLoading: boolean;
  pagination?: {
    currentPage: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  onPageChange: (page: number) => void;
}

const RouteList: React.FC<RouteListProps> = ({
  routes,
  onRouteSelect,
  onRouteDelete,
  isLoading,
  pagination,
  onPageChange
}) => {
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDistance = (distance: { value: number; text: string; unit: string }) => {
    return distance.text;
  };

  const getTransportModeIcon = (mode: string) => {
    switch (mode) {
      case 'driving':
        return '🚗';
      case 'walking':
        return '🚶';
      case 'bicycling':
        return '🚴';
      case 'transit':
        return '🚌';
      default:
        return '🚗';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <MapPin className="mx-auto h-12 w-12 mb-4 text-gray-300" />
        <p className="text-lg font-medium mb-2">No routes yet</p>
        <p className="text-sm">Create your first route to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {routes.map((route) => (
        <Card
          key={route._id}
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => onRouteSelect(route)}
        >
          <CardContent className="p-4">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <h3 className="font-semibold text-lg text-gray-900 mb-1">
                  {route.name}
                </h3>
                {route.description && (
                  <p className="text-sm text-gray-600 mb-2">
                    {route.description}
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">
                  {getTransportModeIcon(route.transportMode)} {route.transportMode}
                </Badge>
                {route.isPublic && (
                  <Badge variant="outline">Public</Badge>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-1" />
                  <span>{formatDistance(route.distance)}</span>
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>{formatDuration(route.duration.value)}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs text-gray-500">
                  {new Date(route.createdAt).toLocaleDateString()}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRouteDelete(route._id);
                  }}
                  className="text-red-600 hover:text-red-800 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-2 text-xs text-gray-500">
              <span>{route.origin.address}</span>
              <span className="mx-2">→</span>
              <span>{route.destination.address}</span>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Pagination */}
      {pagination && (pagination.hasNext || pagination.hasPrev) && (
        <div className="flex justify-between items-center pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pagination.currentPage - 1)}
            disabled={!pagination.hasPrev}
          >
            Previous
          </Button>

          <span className="text-sm text-gray-600">
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pagination.currentPage + 1)}
            disabled={!pagination.hasNext}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default RouteList;