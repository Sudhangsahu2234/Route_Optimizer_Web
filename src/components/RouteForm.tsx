'use client';

import React, { useState } from 'react';
import { RouteCalculationRequest } from '@/types';
import { Button } from '@/components/ui/button';
import { Loader2, MapPin, Navigation } from 'lucide-react';

interface RouteFormProps {
  onSubmit: (routeData: RouteCalculationRequest) => Promise<void>;
  isLoading: boolean;
  initialData?: Partial<RouteCalculationRequest>;
}

const RouteForm: React.FC<RouteFormProps> = ({ onSubmit, isLoading, initialData }) => {
  const [formData, setFormData] = useState<RouteCalculationRequest>({
    origin: '',
    destination: '',
    transportMode: 'driving',
    routeOptions: {
      avoidTolls: false,
      avoidHighways: false,
      avoidFerries: false,
      optimizeWaypoints: true,
    },
    ...initialData,
  });

  const [originInput, setOriginInput] = useState('');
  const [destinationInput, setDestinationInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === 'origin') {
      setOriginInput(value);
      setFormData(prev => ({
        ...prev,
        origin: value,
      }));
    } else if (field === 'destination') {
      setDestinationInput(value);
      setFormData(prev => ({
        ...prev,
        destination: value,
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleOptionChange = (option: string, value: boolean) => {
    setFormData(prev => ({
      ...prev,
      routeOptions: {
        avoidTolls: false,
        avoidHighways: false,
        avoidFerries: false,
        optimizeWaypoints: true,
        ...prev.routeOptions,
        [option]: value,
      },
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Origin
        </label>
        <div className="relative">
          <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={originInput}
            onChange={(e) => handleInputChange('origin', e.target.value)}
            placeholder="Enter starting point"
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Destination
        </label>
        <div className="relative">
          <Navigation className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={destinationInput}
            onChange={(e) => handleInputChange('destination', e.target.value)}
            placeholder="Enter destination"
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Transport Mode
        </label>
        <select
          value={formData.transportMode}
          onChange={(e) => handleInputChange('transportMode', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="driving">Driving</option>
          <option value="walking">Walking</option>
          <option value="bicycling">Bicycling</option>
          <option value="transit">Transit</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Route Options
        </label>
        <div className="space-y-2">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.routeOptions?.avoidTolls || false}
              onChange={(e) => handleOptionChange('avoidTolls', e.target.checked)}
              className="mr-2"
            />
            Avoid tolls
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.routeOptions?.avoidHighways || false}
              onChange={(e) => handleOptionChange('avoidHighways', e.target.checked)}
              className="mr-2"
            />
            Avoid highways
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={formData.routeOptions?.avoidFerries || false}
              onChange={(e) => handleOptionChange('avoidFerries', e.target.checked)}
              className="mr-2"
            />
            Avoid ferries
          </label>
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Calculating Route...
          </>
        ) : (
          <>
            <Navigation className="mr-2 h-4 w-4" />
            Calculate Route
          </>
        )}
      </Button>
    </form>
  );
};

export default RouteForm;