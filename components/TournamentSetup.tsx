import React, { useState, useEffect } from 'react';
import { TournamentType, PlayerCategory, TournamentSettings } from '../types';

interface TournamentSetupProps {
  initialSettings: TournamentSettings | null;
  onSave: (settings: TournamentSettings) => void;
}

const TournamentSetup: React.FC<TournamentSetupProps> = ({ initialSettings, onSave }) => {
  const [tournamentName, setTournamentName] = useState(initialSettings?.name || '');
  const [selectedTypes, setSelectedTypes] = useState<TournamentType[]>(initialSettings?.types || []);
  const [selectedCategories, setSelectedCategories] = useState<PlayerCategory[]>(
    initialSettings?.categories || [],
  );

  useEffect(() => {
    if (initialSettings) {
      setTournamentName(initialSettings.name);
      setSelectedTypes(initialSettings.types);
      setSelectedCategories(initialSettings.categories);
    }
  }, [initialSettings]);

  const handleTypeChange = (type: TournamentType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const handleCategoryChange = (category: PlayerCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  };

  const handleSave = () => {
    if (!tournamentName.trim()) {
      alert('Tournament Name is required.');
      return;
    }
    if (selectedTypes.length === 0) {
      alert('At least one Tournament Type must be selected.');
      return;
    }
    if (selectedCategories.length === 0) {
      alert('At least one Player Category must be selected.');
      return;
    }

    onSave({
      name: tournamentName,
      types: selectedTypes,
      categories: selectedCategories,
    });
    alert('Tournament settings saved successfully!');
  };

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
      <h2 className="text-2xl font-bold text-purple-400 mb-6">Tournament Setup</h2>

      <div className="mb-6">
        <label htmlFor="tournamentName" className="block text-gray-300 text-lg font-semibold mb-2">
          Tournament Name:
        </label>
        <input
          type="text"
          id="tournamentName"
          className="w-full p-3 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors duration-200"
          value={tournamentName}
          onChange={(e) => setTournamentName(e.target.value)}
          placeholder="e.g., Summer Open 2024"
          required
        />
      </div>

      <div className="mb-6">
        <h3 className="block text-gray-300 text-lg font-semibold mb-3">Tournament Types:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(TournamentType).map((type) => (
            <label
              key={type}
              className="flex items-center space-x-3 p-3 bg-gray-700 rounded-md cursor-pointer hover:bg-gray-600 transition-colors duration-200"
            >
              <input
                type="checkbox"
                className="form-checkbox h-5 w-5 text-purple-600 bg-gray-900 border-gray-500 focus:ring-purple-500 rounded"
                checked={selectedTypes.includes(type)}
                onChange={() => handleTypeChange(type)}
              />
              <span className="text-gray-100 text-base">{type}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <h3 className="block text-gray-300 text-lg font-semibold mb-3">Player Categories:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(PlayerCategory).map((category) => (
            <label
              key={category}
              className="flex items-center space-x-3 p-3 bg-gray-700 rounded-md cursor-pointer hover:bg-gray-600 transition-colors duration-200"
            >
              <input
                type="checkbox"
                className="form-checkbox h-5 w-5 text-purple-600 bg-gray-900 border-gray-500 focus:ring-purple-500 rounded"
                checked={selectedCategories.includes(category)}
                onChange={() => handleCategoryChange(category)}
              />
              <span className="text-gray-100 text-base">{category}</span>
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={handleSave}
        className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-md w-full transition-colors duration-200"
      >
        Save Tournament Settings
      </button>
    </div>
  );
};

export default TournamentSetup;
