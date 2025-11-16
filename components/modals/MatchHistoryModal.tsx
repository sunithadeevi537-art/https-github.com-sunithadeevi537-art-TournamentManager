import React from 'react';
import { MatchHistoryEntry } from '../../types';

interface MatchHistoryModalProps {
  history: MatchHistoryEntry[];
  matchName: string;
  onClose: () => void;
}

const MatchHistoryModal: React.FC<MatchHistoryModalProps> = ({ history, matchName, onClose }) => {
  if (!history || history.length === 0) {
    return (
      <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50">
        <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-lg border border-purple-600">
          <h3 className="text-xl font-bold text-purple-400 mb-4">Match History: {matchName}</h3>
          <p className="text-gray-300">No history available for this match.</p>
          <button
            onClick={onClose}
            className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-2xl border border-purple-600 max-h-[90vh] overflow-y-auto">
        <h3 className="text-2xl font-bold text-purple-400 mb-6">Match History: {matchName}</h3>
        <div className="space-y-4">
          {history.map((entry, index) => (
            <div key={index} className="bg-gray-700 p-4 rounded-md shadow-sm border border-gray-600">
              <p className="text-sm text-gray-400 mb-1">
                <span className="font-semibold">Timestamp:</span>{' '}
                {new Date(entry.timestamp).toLocaleString()}
              </p>
              <p className="text-sm text-gray-400 mb-2">
                <span className="font-semibold">Changed By:</span> {entry.changedBy}
              </p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-semibold text-gray-300">Old State:</p>
                  <ul className="list-disc list-inside text-gray-300">
                    <li>Score: {entry.oldState.player1Score ?? 'N/A'} - {entry.oldState.player2Score ?? 'N/A'}</li>
                    <li>Status: {entry.oldState.status}</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-gray-300">New State:</p>
                  <ul className="list-disc list-inside text-gray-300">
                    <li>Score: {entry.newState.player1Score ?? 'N/A'} - {entry.newState.player2Score ?? 'N/A'}</li>
                    <li>Status: {entry.newState.status}</li>
                  </ul>
                </div>
              </div>
              {entry.reason && (
                <p className="text-sm text-gray-300 mt-2">
                  <span className="font-semibold">Reason:</span> {entry.reason}
                </p>
              )}
            </div>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-8 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default MatchHistoryModal;
