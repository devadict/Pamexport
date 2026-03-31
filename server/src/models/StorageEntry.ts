import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'
import type { FrozenSpecies, ServiceType } from './enums.js'
import type { Client } from './Client.js'
import type { Tunnel } from './Tunnel.js'

/**
 * Une entrée de stock (dépôt) : client, produit, tunnel, dates pour facturation au kg / semaine.
 * Jours calendaires pour la durée ; l’heure d’entrée est conservée à titre d’audit.
 */
export class StorageEntry extends Model {
  declare id: number
  declare clientId: number
  declare tunnelId: number
  declare serviceType: ServiceType
  /**
   * Tarif appliqué à la sortie (ex. AUTRES = tarif « autres espèces »).
   * Le nom commercial reste dans `productName` (ex. poutargue) même si frozenSpecies est AUTRES.
   */
  declare frozenSpecies: FrozenSpecies | null
  declare entryDate: string
  declare entryTime: string
  declare exitDate: string | null
  declare productName: string
  /** Poids facturable (kg) = poids au dépôt. */
  declare weightKg: string
  /** Cartons au dépôt (inchangé après entrée). */
  declare cartonCount: number
  /**
   * Cartons encore en chambre (décrémenté à la validation facture).
   * Le kg restant affiché en API est estimé : (weightKg/cartonCount) × remainingCartonCount.
   */
  declare remainingCartonCount: number
  declare pointerName: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  declare client?: Client
  declare tunnel?: Tunnel
}

export function initStorageEntry(sequelize: Sequelize) {
  StorageEntry.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      clientId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'clients', key: 'id' },
      },
      tunnelId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'tunnels', key: 'id' },
      },
      serviceType: {
        type: DataTypes.ENUM('CONGELATION', 'STOCKAGE'),
        allowNull: false,
      },
      frozenSpecies: {
        type: DataTypes.ENUM('POULPE', 'CALAMAR', 'AUTRES'),
        allowNull: true,
      },
      entryDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      entryTime: {
        type: DataTypes.STRING(8),
        allowNull: false,
        comment: 'HH:mm:ss',
      },
      exitDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      productName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        comment: 'Libellé métier (ex. poutargue) ; distinct de frozenSpecies pour le calcul tarifaire',
      },
      weightKg: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: false,
      },
      cartonCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1 },
      },
      remainingCartonCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      pointerName: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'StorageEntry',
      tableName: 'storage_entries',
      timestamps: true,
    },
  )
}
