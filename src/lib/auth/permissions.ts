import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

export const ac = createAccessControl(defaultStatements);

export const user = ac.newRole({
  user: [],
  session: [],
});

export const officer = ac.newRole({
  user: [],
  session: [],
});

export const supervisor = ac.newRole({
  user: [],
  session: [],
});

export const admin = ac.newRole({
  ...adminAc.statements,
});

export const authRoles = {
  user,
  officer,
  supervisor,
  admin,
};
