const { ModelSchema, SchemaTypes, DatabaseModel } = require('@app-core/mongoose');

const modelName = 'users';

/**
 * @typedef {Object} UserModelSchema
 * @property {String} _id
 * @property {String} email
 * @property {String} password
 * @property {Number} created
 * @property {Number} updated
 */

const schemaConfig = {
  _id: { type: SchemaTypes.ULID, required: true },
  email: { type: SchemaTypes.String, unique: true, index: true },
  password: { type: SchemaTypes.String, required: true },
  created: { type: SchemaTypes.Number, required: true },
  updated: { type: SchemaTypes.Number, required: true },
};

const modelSchema = new ModelSchema(schemaConfig, { collection: modelName });

/** @type {ModelSchema} */
module.exports = DatabaseModel.model(modelName, modelSchema);

